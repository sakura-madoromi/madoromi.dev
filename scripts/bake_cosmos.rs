use std::fs::File;
use std::io::{BufWriter, Write};
use std::thread;

const WIDTH: usize = 2048;
const HEIGHT: usize = 1280;

#[inline]
fn fract(x: f32) -> f32 {
    x - x.floor()
}

#[inline]
fn clamp01(x: f32) -> f32 {
    x.clamp(0.0, 1.0)
}

#[inline]
fn mix(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}

#[inline]
fn smoothstep(edge0: f32, edge1: f32, x: f32) -> f32 {
    let t = clamp01((x - edge0) / (edge1 - edge0));
    t * t * (3.0 - 2.0 * t)
}

#[inline]
fn hash21(x: f32, y: f32) -> f32 {
    let mut px = fract(x * 127.1);
    let mut py = fract(y * 311.7);
    let d = px * (px + 34.53) + py * (py + 34.53);
    px += d;
    py += d;
    fract(px * py)
}

#[inline]
fn noise(x: f32, y: f32) -> f32 {
    let ix = x.floor();
    let iy = y.floor();
    let fx = x - ix;
    let fy = y - iy;
    let ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0);
    let uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0);

    let a = hash21(ix, iy);
    let b = hash21(ix + 1.0, iy);
    let c = hash21(ix, iy + 1.0);
    let d = hash21(ix + 1.0, iy + 1.0);

    mix(mix(a, b, ux), mix(c, d, ux), uy)
}

fn fbm(mut x: f32, mut y: f32) -> f32 {
    let mut v = 0.0;
    let mut amp = 0.5;
    for _ in 0..5 {
        v += amp * noise(x, y);
        let nx = 0.80 * x + 0.60 * y;
        let ny = -0.60 * x + 0.80 * y;
        x = nx * 2.05 + 13.7;
        y = ny * 2.05 + 29.1;
        amp *= 0.5;
    }
    v
}

fn ridged(mut x: f32, mut y: f32) -> f32 {
    let mut v = 0.0;
    let mut amp = 0.54;
    let mut w = 1.0;
    for _ in 0..4 {
        let mut n = 1.0 - (noise(x, y) * 2.0 - 1.0).abs();
        n = n * n * w;
        w = (n * 1.8).clamp(0.2, 1.0);
        v += n * amp;
        let nx = 0.80 * x + 0.60 * y;
        let ny = -0.60 * x + 0.80 * y;
        x = nx * 2.12 + 9.1;
        y = ny * 2.12 + 17.4;
        amp *= 0.5;
    }
    v
}

#[inline]
fn rot2(x: f32, y: f32, a: f32) -> (f32, f32) {
    let c = a.cos();
    let s = a.sin();
    (x * c - y * s, x * s + y * c)
}

struct Rng(u64);
impl Rng {
    fn f32(&mut self) -> f32 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        ((x >> 40) as f32) / ((1u64 << 24) as f32)
    }
}

// 1:1 faithful port of the 3D spherical sakura Milky Way + Great Rift vista
fn eval_galaxy_dome(u: f32, v: f32, aspect: f32) -> [f32; 3] {
    let screen_x = (u - 0.5) * aspect;
    let screen_y = v - 0.5;

    // True 3D perspective ray (same FOV as the loved real-time shader, slight overscan baked in)
    let len = (screen_x * screen_x + screen_y * screen_y + 1.24 * 1.24).sqrt();
    let rd_x = screen_x / len;
    let rd_y = screen_y / len;
    let rd_z = 1.24 / len;

    // Slight poised camera angle matching t = 12.0
    let (rx, rz) = rot2(rd_x, rd_z, 0.012);
    let (ry, rz) = rot2(rd_y, rz, 0.018);

    // Transform into tilted galactic coordinates
    let (gx, gy) = rot2(rx, ry, -0.52);
    let (gy, gz) = rot2(gy, rz, 0.14);

    let lon = gx.atan2(gz);
    let lat = gy.clamp(-1.0, 1.0).asin();

    let lat_shifted = lat - 0.06;
    let gal_u = lon * 1.35 + 0.054;
    let gal_v = lat_shifted * 1.55;

    let warp_x = fbm(gal_u * 1.7 + 1.47, gal_v * 1.7 + 5.16);
    let warp_y = fbm(gal_u * 1.7 + 7.75, gal_v * 1.7 + 2.16);

    let cloud_fine = fbm(gal_u * 2.8 + (warp_x - 0.5) * 1.45, gal_v * 2.8 + (warp_y - 0.5) * 1.45);
    let cloud_fil = ridged(gal_u * 3.1 + (warp_x - 0.5) * 1.65, gal_v * 3.1 + (warp_y - 0.5) * 1.65);

    let warped_lat = lat_shifted + (warp_y - 0.5) * 0.22;
    let wide_band = (-(warped_lat * 2.85).powi(2)).exp();
    let core_band = (-(warped_lat * 6.2).powi(2)).exp();

    let cdx = (lon - 0.42) * 2.3;
    let cdy = (lat_shifted - 0.03) * 4.2;
    let distant_core = (-(cdx * cdx + cdy * cdy)).exp();

    // Great Rift dark interstellar dust lane
    let rift_noise = fbm(
        gal_u * 3.6 + (warp_x - 0.5) * 1.9 + 3.3,
        gal_v * 3.6 + (warp_y - 0.5) * 1.9 - 2.7,
    );
    let rift_band = (-((warped_lat + (warp_x - 0.5) * 0.12) * 8.5).powi(2)).exp();
    let dark_dust = smoothstep(0.36, 0.72, rift_noise) * rift_band * 0.76;

    // Deep velvet midnight void
    let v_t = smoothstep(-0.6, 0.6, ry);
    let void_r = mix(0.011, 0.006, v_t);
    let void_g = mix(0.014, 0.008, v_t);
    let void_b = mix(0.028, 0.017, v_t);

    let deep_indigo = [0.11, 0.17, 0.34];
    let twilight_plum = [0.30, 0.11, 0.23];
    let sakura_mist = [0.84, 0.44, 0.60];
    let blossom_glow = [0.98, 0.72, 0.82];
    let starlight_blue = [0.46, 0.70, 0.94];
    let pearl_gold = [0.98, 0.84, 0.68];

    let mut gr = 0.0f32;
    let mut gg = 0.0f32;
    let mut gb = 0.0f32;

    let t_bg = smoothstep(0.25, 0.78, cloud_fine);
    let bg_gain = wide_band * (0.28 + 0.42 * cloud_fine);
    gr += mix(deep_indigo[0], twilight_plum[0], t_bg) * bg_gain;
    gg += mix(deep_indigo[1], twilight_plum[1], t_bg) * bg_gain;
    gb += mix(deep_indigo[2], twilight_plum[2], t_bg) * bg_gain;

    let sakura_mask = core_band * (0.45 * cloud_fine + 0.55 * cloud_fil);
    let t_sak = smoothstep(0.35, 0.85, cloud_fil);
    gr += mix(sakura_mist[0], blossom_glow[0], t_sak) * sakura_mask * 0.54;
    gg += mix(sakura_mist[1], blossom_glow[1], t_sak) * sakura_mask * 0.54;
    gb += mix(sakura_mist[2], blossom_glow[2], t_sak) * sakura_mask * 0.54;

    let blue_pocket = wide_band * smoothstep(0.44, 0.84, warp_x) * (1.0 - core_band * 0.45);
    gr += starlight_blue[0] * blue_pocket * 0.16;
    gg += starlight_blue[1] * blue_pocket * 0.16;
    gb += starlight_blue[2] * blue_pocket * 0.16;

    let core_detail = 0.55 + 0.45 * cloud_fil;
    gr += mix(blossom_glow[0], pearl_gold[0], 0.36) * distant_core * core_detail * 0.42;
    gg += mix(blossom_glow[1], pearl_gold[1], 0.36) * distant_core * core_detail * 0.42;
    gb += mix(blossom_glow[2], pearl_gold[2], 0.36) * distant_core * core_detail * 0.42;

    gr *= 1.0 - dark_dust;
    gg *= 1.0 - dark_dust;
    gb *= 1.0 - dark_dust;

    let left_calm = mix(0.55, 1.0, smoothstep(0.18, 0.62, u));
    gr *= left_calm;
    gg *= left_calm;
    gb *= left_calm;

    let vig_x = (u - 0.5) * 0.78;
    let vig_y = (v - 0.5) * 0.78;
    let vig = (1.0 - (vig_x * vig_x + vig_y * vig_y)).clamp(0.76, 1.02);

    let mut out = [(void_r + gr) * vig, (void_g + gg) * vig, (void_b + gb) * vig];
    for ch in &mut out {
        let val = *ch;
        *ch = (val * (1.0 + val * 0.16)) / (1.0 + val * 0.72);
    }
    out
}

fn main() {
    let aspect = WIDTH as f32 / HEIGHT as f32;
    let threads = thread::available_parallelism().map(|n| n.get()).unwrap_or(4);
    let rows_per_chunk = (HEIGHT + threads - 1) / threads;

    let mut pixels = vec![0u8; WIDTH * HEIGHT * 3];

    thread::scope(|s| {
        let mut rest = pixels.as_mut_slice();
        let mut start_row = 0usize;

        for t_idx in 0..threads {
            if start_row >= HEIGHT {
                break;
            }
            let rows = rows_per_chunk.min(HEIGHT - start_row);
            let (chunk, next) = rest.split_at_mut(rows * WIDTH * 3);
            rest = next;

            let y_base = start_row;
            start_row += rows;

            s.spawn(move || {
                let mut dither_rng = Rng(0x9E37_79B9_7F4A_7C15 ^ (t_idx as u64 + 1));
                for local_y in 0..rows {
                    let y = y_base + local_y;
                    let v = 1.0 - (y as f32 + 0.5) / HEIGHT as f32;
                    let row_off = local_y * WIDTH * 3;
                    for x in 0..WIDTH {
                        let u = (x as f32 + 0.5) / WIDTH as f32;
                        let col = eval_galaxy_dome(u, v, aspect);
                        let p = row_off + x * 3;
                        for ch in 0..3 {
                            let d = (dither_rng.f32() - 0.5) * (1.2 / 255.0);
                            chunk[p + ch] = (clamp01(col[ch] + d) * 255.0).round() as u8;
                        }
                    }
                }
            });
        }
    });

    let out = File::create("scripts/cosmos-dark.ppm").expect("create ppm");
    let mut writer = BufWriter::new(out);
    writeln!(writer, "P6\n{} {}\n255", WIDTH, HEIGHT).expect("write header");
    writer.write_all(&pixels).expect("write pixels");
    writer.flush().expect("flush");
    println!("Baked clean {}x{} sakura galactic dome.", WIDTH, HEIGHT);
}
