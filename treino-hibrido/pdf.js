// Gerador mínimo de PDF (A4, Helvetica), sem bibliotecas externas e sem internet.
class PDF {
  constructor() { this.pags = []; this.nova(); }
  nova() { this.c = []; this.pags.push(this.c); this.y = 790; }
  espaco(h) { if (this.y - h < 50) this.nova(); }
  static txt(s) {
    let o = '';
    for (const ch of String(s).replace(/[\u2013\u2014\u2212]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')) {
      const n = ch.codePointAt(0);
      if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch;
      else if (n >= 32 && n < 127) o += ch;
      else if (n >= 160 && n < 256) o += '\\' + n.toString(8).padStart(3, '0');
      else o += n < 32 ? ' ' : '?';
    }
    return o;
  }
  cor(h, op) { const v = [1, 3, 5].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3)).join(' '); this.c.push(v + ' ' + op); }
  t(s, x, y, tam = 10, neg = false, cor = '#14202b') {
    this.cor(cor, 'rg'); this.c.push(`BT /F${neg ? 2 : 1} ${tam} Tf ${x} ${y.toFixed(1)} Td (${PDF.txt(s)}) Tj ET`);
  }
  linha(pts, cor = '#c4ccd4', esp = 0.6) {
    this.cor(cor, 'RG');
    this.c.push(`${esp} w 1 J 1 j ` + pts.map((p, i) => `${p[0].toFixed(1)} ${p[1].toFixed(1)} ${i ? 'l' : 'm'}`).join(' ') + ' S');
  }
  ret(x, y, w, h, cor) { this.cor(cor, 'rg'); this.c.push(`${x} ${y} ${w} ${h} re f`); }
  // Curva simples dentro de uma caixa
  curva(vals, x, y, w, h, cor) {
    if (vals.length < 2) return;
    const a = Math.min(...vals), b = Math.max(...vals), d = b - a;
    this.linha(vals.map((v, i) => [x + w * i / (vals.length - 1), y + (d ? h * (v - a) / d : h / 2)]), cor, 1.4);
  }
  blob() {
    const n = this.pags.length, obj = [];
    obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    obj[2] = `<< /Type /Pages /Count ${n} /Kids [${this.pags.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`;
    obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    this.pags.forEach((c, i) => {
      const s = c.join('\n');
      obj[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`;
      obj[6 + i * 2] = `<< /Length ${s.length} >>\nstream\n${s}\nendstream`;
    });
    let out = '%PDF-1.4\n'; const pos = [];
    for (let i = 1; i < obj.length; i++) { pos[i] = out.length; out += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
    const x = out.length;
    out += `xref\n0 ${obj.length}\n0000000000 65535 f \n` + pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer << /Size ${obj.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return new Blob([out], { type: 'application/pdf' });
  }
}
