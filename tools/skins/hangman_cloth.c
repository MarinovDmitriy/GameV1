/* The cloth of tools/skins/hangman.py: threads of fixed length (XPBD, many small steps, one pass each), a body of tapered capsules under them, and a cloth that feels itself and the others. */
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { int a, b; } P2;
static int *head, *nxt, HN; static P2 *pairs; static int np_, cap_;
static inline unsigned hs(int x, int y, int z) { return ((unsigned)(x * 92837111) ^ (unsigned)(y * 689287499) ^ (unsigned)(z * 283923481)) & (HN - 1); }
/* who is near whom: once a frame, with room to move. Neighbours in the weave do not count. */
static void near_(int n, const float *x, const float *th, const float *to, const int *pid, const int *gi, const int *nus, const float *w, float room) {
  if (!head) { HN = 1 << 18; head = malloc(HN * sizeof(int)); nxt = malloc(n * sizeof(int)); cap_ = n * 40; pairs = malloc(cap_ * sizeof(P2)); }
  float C = 0.0135f + room; memset(head, -1, HN * sizeof(int)); np_ = 0;
  for (int i = 0; i < n; i++) {
    int cx = (int)floorf(x[i * 3] / C), cy = (int)floorf(x[i * 3 + 1] / C), cz = (int)floorf(x[i * 3 + 2] / C);
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) for (int j = head[hs(cx + a, cy + b, cz + c)]; j >= 0; j = nxt[j]) {
      if (w[i] + w[j] == 0) continue;
      float dx = x[i * 3] - x[j * 3], dy = x[i * 3 + 1] - x[j * 3 + 1], dz = x[i * 3 + 2] - x[j * 3 + 2], r = (pid[i] == pid[j] ? th[i] + th[j] : to[pid[i]] + to[pid[j]]) + room; if (dx * dx + dy * dy + dz * dz > r * r) continue;
      if (pid[i] == pid[j]) { int du = abs(gi[i * 2 + 1] - gi[j * 2 + 1]), dv = abs(gi[i * 2] - gi[j * 2]), nu = nus[pid[i]]; if (nu - du < du) du = nu - du; if (du <= 2 && dv <= 2) continue; }
      if (np_ < cap_) { pairs[np_].a = i; pairs[np_++].b = j; }
    }
    unsigned h = hs(cx, cy, cz); nxt[i] = head[h]; head[h] = i;
  }
}
/* th: how thick a thread is to its own cloth (never more than the weave lets it), to: how thick the cloth is to the others */
void frame(int n, float *x, float *v, const float *w, const float *th, const float *to, const int *pid, const int *gi, const int *nus, const float *gc, const float *g0, const float *g1, int nc, const int *ci, const int *cj, const float *cr, const float *cc, const int *ct,
           int nk, const float *a0, const float *b0, const float *a1, const float *b1, const float *kr, const int *mask, const float *infl, const float *fric, float dt, int sub, float damp, float t0) {
  static float *p = 0; if (!p) p = malloc(n * 12); const float h = dt / sub, ih2 = 1 / (h * h), kd = expf(-damp * h), vmax = 0.0045f / h;
  for (int s = 0; s < sub; s++) {
    if (s % 8 == 0) near_(n, x, th, to, pid, gi, nus, w, 0.0045f);
    float k = (s + 1.0f) / sub, k0 = (float)s / sub, T = t0 + k * dt;
    for (int i = 0; i < n * 3; i++) p[i] = x[i];
    for (int i = 0; i < n; i++) {
      if (w[i] == 0) { for (int d = 0; d < 3; d++) x[i * 3 + d] = g0[i * 3 + d] * (1 - k) + g1[i * 3 + d] * k; continue; }
      float *q = v + i * 3; q[1] -= 9.81f * h; /* the hall breathes a little, or every fold would be the same */ float gx = 0.5f * sinf(T * 2.1f + x[i * 3 + 1] * 5.0f + x[i * 3 + 2] * 4.0f), gz = 0.5f * sinf(T * 1.7f + x[i * 3 + 1] * 4.0f + x[i * 3] * 5.0f); q[0] += gx * h; q[2] += gz * h;
      float sp = sqrtf(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]), m = kd * (sp > vmax ? vmax / sp : 1); for (int d = 0; d < 3; d++) { q[d] *= m; x[i * 3 + d] += q[d] * h; }
      if (gc[i] > 0) { float a = gc[i] * ih2, f = 1 / (1 + a); for (int d = 0; d < 3; d++) x[i * 3 + d] += (g0[i * 3 + d] * (1 - k) + g1[i * 3 + d] * k - x[i * 3 + d]) * f; }
    }
    for (int c0 = 0; c0 < nc; c0++) { int c = s & 1 ? nc - 1 - c0 : c0, i = ci[c], j = cj[c]; float wi = w[i], wj = w[j], W = wi + wj; if (W == 0) continue; float *a = x + i * 3, *b = x + j * 3, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], l = sqrtf(dx * dx + dy * dy + dz * dz) + 1e-9f, C = l - cr[c]; if (ct[c] == 1 && C > 0) continue; float f = -C / (W + cc[c] * ih2) / l; a[0] += dx * f * wi; a[1] += dy * f * wi; a[2] += dz * f * wi; b[0] -= dx * f * wj; b[1] -= dy * f * wj; b[2] -= dz * f * wj; }
    for (int q = 0; q < np_; q++) {
      int i = pairs[q].a, j = pairs[q].b; float *a = x + i * 3, *b = x + j * 3, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], r = pid[i] == pid[j] ? th[i] + th[j] : to[pid[i]] + to[pid[j]], l2 = dx * dx + dy * dy + dz * dz; if (l2 > r * r || l2 < 1e-12f) continue; float l = sqrtf(l2), W = w[i] + w[j], f = (r - l) / l / W * 0.8f, wi = w[i] * f, wj = w[j] * f;
      a[0] += dx * wi; a[1] += dy * wi; a[2] += dz * wi; b[0] -= dx * wj; b[1] -= dy * wj; b[2] -= dz * wj;
      float ux = (a[0] - p[i * 3]) - (b[0] - p[j * 3]), uy = (a[1] - p[i * 3 + 1]) - (b[1] - p[j * 3 + 1]), uz = (a[2] - p[i * 3 + 2]) - (b[2] - p[j * 3 + 2]), g = 0.25f / W; a[0] -= ux * g * w[i]; a[1] -= uy * g * w[i]; a[2] -= uz * g * w[i]; b[0] += ux * g * w[j]; b[1] += uy * g * w[j]; b[2] += uz * g * w[j];
    }
    for (int i = 0; i < n; i++) {
      if (w[i] == 0) continue; float *q = x + i * 3; const int *mk = mask + pid[i] * nk; float of = infl[pid[i]] + th[i];
      for (int c = 0; c < nk; c++) {
        if (!mk[c]) continue; const float *A0 = a0 + c * 3, *B0 = b0 + c * 3, *A1 = a1 + c * 3, *B1 = b1 + c * 3; float A[3], B[3], e[3], d[3]; for (int m = 0; m < 3; m++) { A[m] = A0[m] * (1 - k) + A1[m] * k; B[m] = B0[m] * (1 - k) + B1[m] * k; e[m] = B[m] - A[m]; d[m] = q[m] - A[m]; }
        float hh = (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] + 1e-9f); hh = hh < 0 ? 0 : hh > 1 ? 1 : hh; float r = kr[c * 2] + (kr[c * 2 + 1] - kr[c * 2]) * hh + of; for (int m = 0; m < 3; m++) d[m] -= e[m] * hh; float l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (l2 > r * r) continue;
        float l = sqrtf(l2) + 1e-9f, pen = r - l; for (int m = 0; m < 3; m++) { d[m] /= l; q[m] += d[m] * pen; }
        float u[3], un = 0; for (int m = 0; m < 3; m++) { float mv = ((A1[m] - A0[m]) * (1 - hh) + (B1[m] - B0[m]) * hh) * (k - k0); u[m] = q[m] - p[i * 3 + m] - mv; un += u[m] * d[m]; } float ut = 0; for (int m = 0; m < 3; m++) { u[m] -= un * d[m]; ut += u[m] * u[m]; } ut = sqrtf(ut) + 1e-9f; float mx = fric[pid[i]] * pen / ut + 0.02f; if (mx > 1) mx = 1; for (int m = 0; m < 3; m++) q[m] -= u[m] * mx;
      }
      if (q[1] < 0.006f) { q[1] = 0.006f; q[0] = p[i * 3] + (q[0] - p[i * 3]) * 0.3f; q[2] = p[i * 3 + 2] + (q[2] - p[i * 3 + 2]) * 0.3f; }
    }
    for (int i = 0; i < n * 3; i++) v[i] = (x[i] - p[i]) / h;
    /* thick cloth is slow: what trembles between two neighbours is taken out, what they do together stays */
    for (int c = 0; c < nc; c++) { if (ct[c]) continue; int i = ci[c], j = cj[c]; if (w[i] == 0 || w[j] == 0) continue; for (int d = 0; d < 3; d++) { float u = (v[j * 3 + d] - v[i * 3 + d]) * 0.12f; v[i * 3 + d] += u; v[j * 3 + d] -= u; } }
  }
}
