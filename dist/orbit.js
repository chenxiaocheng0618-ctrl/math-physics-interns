// A projected torus of wire meridians and parallels, drawn at device resolution.
(() => {
  const canvas = document.getElementById('orbit');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = Math.PI * 2;
  function draw() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const unit = Math.min(width / 4.75, height / 2.85);
    const cx = width * .52, cy = height * .52;
    function project(u, v, ring = 1.19, tube = .47) {
      const r = ring + tube * Math.cos(v);
      const x = r * Math.cos(u), y = r * Math.sin(u), z = tube * Math.sin(v);
      const yp = y * .45 - z * .894, depth = .894 * y + .45 * z;
      return [cx + unit * (x * .951 + yp * .309), cy + unit * (yp * .951 - x * .309), depth];
    }
    function line(p, q, color, weight) {
      ctx.strokeStyle=color; ctx.lineWidth=weight; ctx.beginPath();
      ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke();
    }
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 2.25);
    halo.addColorStop(0,'rgba(41,118,184,.21)'); halo.addColorStop(1,'rgba(41,118,184,0)');
    ctx.fillStyle=halo; ctx.fillRect(0,0,width,height);
    // Thin concentric tracks extend the instrument illustration beyond the coil.
    for (const radius of [1.88,2.04]) {
      ctx.beginPath();
      for (let j=0;j<=200;j++) {
        const p=project(tau*j/200,0,radius,0);
        if (!j) ctx.moveTo(p[0],p[1]); else ctx.lineTo(p[0],p[1]);
      }
      ctx.strokeStyle='rgba(116,174,211,.44)'; ctx.lineWidth=.7;
      ctx.setLineDash(radius>2?[3,6]:[]);ctx.stroke();ctx.setLineDash([]);
    }
    const polygons=[], nu=94,nv=32;
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) {
      const u=tau*i/nu,v=tau*j/nv;
      const points=[project(u,v),project(u+tau/nu,v),project(u+tau/nu,v+tau/nv),project(u,v+tau/nv)];
      polygons.push({points,depth:points.reduce((s,p)=>s+p[2],0)/4,u,v});
    }
    polygons.sort((a,b)=>a.depth-b.depth);
    for (const {points,depth,u,v} of polygons) {
      const light = Math.max(0, .45+.34*Math.sin(v)+.26*Math.cos(u+1));
      ctx.beginPath(); points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
      ctx.fillStyle='rgb('+[16+18*light,48+41*light,82+45*light].map(Math.round).join(',')+')';
      ctx.fill();
      ctx.strokeStyle='rgba(142,212,248,'+(.18+light*.48+Math.max(0,depth)*.09)+')';
      ctx.lineWidth=.66;ctx.stroke();
    }
    for (const [a,r] of [[2.7,1.88],[5.8,2.04],[.78,1.88]]) {
      const [x,y]=project(a,0,r,0);
      ctx.beginPath();ctx.arc(x,y,3.1,0,tau);ctx.fillStyle='#a0dcd7';ctx.fill();
    }
    for (const [x,y] of [[.18,.25],[.83,.2],[.81,.8],[.16,.8]]) {
      line([x*width-3,y*height],[x*width+3,y*height],'#7297b7',.8);
      line([x*width,y*height-3],[x*width,y*height+3],'#7297b7',.8);
    }
  }
  new ResizeObserver(draw).observe(canvas);
})();
