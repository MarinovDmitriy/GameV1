// Where a frame goes (F3): JS time, GPU time (EXT_disjoint_timer_query, Chrome / Edge) and the worst frame of the last seconds.
export function makePerf(gl) {
  const ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2'), open = [];
  let q = null, t0 = 0, last = 0, worst = 0, worstT = 0, tick = 0;
  const P = {
    on: false, cpu: 0, gpu: ext ? 0 : null, worst: 0,
    begin(now) {
      if (last) { const d = now - last; if (d > worst) worst = d; if (now - worstT > 3000) { P.worst = worst; worst = 0; worstT = now; } } last = now; t0 = performance.now();
      if (P.on && ext && !q && open.length < 4 && ++tick % 8 === 0) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    },
    end() {
      P.cpu += (performance.now() - t0 - P.cpu) * 0.05;
      if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push(q); q = null; }
      while (open.length && gl.getQueryParameter(open[0], gl.QUERY_RESULT_AVAILABLE)) { const o = open.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) P.gpu += (gl.getQueryParameter(o, gl.QUERY_RESULT) / 1e6 - P.gpu) * 0.3; gl.deleteQuery(o); }
    },
  };
  return P;
}
