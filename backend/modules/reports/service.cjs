'use strict';
const PDF = require('pdfkit');
const { completionLabel } = require('../../../progress.js');
const font = (n) => require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans' + n + '.ttf');
module.exports = async function report(p, specialist, s, filter) {
  const doc = new PDF({
    size: 'A4',
    margin: 0,
    compress: true,
    info: { Title: 'MotionTrace', Author: 'MotionTrace' },
  });
  const chunks = [];
  const output = new Promise((resolve, reject) => {
    doc.on('data', (b) => chunks.push(b));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
  doc.registerFont('regular', font('')).registerFont('bold', font('-Bold'));
  const ink = '#123d40',
    grey = '#496566',
    mint = '#08766d',
    pale = '#eef6f4',
    white = '#ffffff';
  const date = (d) => d.split('-').reverse().join('.');
  const num = (n) => (n == null ? '—' : Number(n.toFixed(1)).toLocaleString('az-AZ'));
  const sides = { left: 'sol', right: 'sağ', both: 'hər iki tərəf' };
  const period = date(s.series[0].day) + ' – ' + date(s.series.at(-1).day);
  const choice = s.choices.get(filter),
    focus = choice ? choice.exercise + ' · ' + sides[choice.limb] : 'Bütün hərəkətlər';
  function text(value, x, y, size = 10, bold = false, color = ink, width = 515, align = 'left') {
    doc
      .font(bold ? 'bold' : 'regular')
      .fontSize(size)
      .fillColor(color);
    const line = String(value).replace(/[\r\n\t]+/g, ' ');
    while (doc.widthOfString(line) > width && size > 7) doc.fontSize((size -= 0.5));
    doc.text(line, x, y, { width, height: size * 1.4, ellipsis: true, align });
  }
  const rect = (x, y, w, h, c, r = 0) => doc.roundedRect(x, y, w, h, r).fill(c);
  let page = 0;
  function header(title) {
    if (page++) doc.addPage();
    rect(0, 0, 595.3, 6, mint);
    text('MotionTrace', 40, 27, 14, true, mint);
    text('REABİLİTASİYA   /   MƏXFİ', 40, 30, 9, true, grey, 515, 'right');
    text(title, 40, 59, 22, true);
    text(period, 40, 93, 10, false, grey);
    text(p.label + '  ·  ' + p.id.slice(0, 6), 252, 93, 10, true, ink, 303, 'right');
    rect(40, 785, 515, 1, '#ccddda');
    text('Məşq qeydləri klinik qiymətləndirməni əvəz etmir.', 40, 797, 8, false, grey);
    text('MotionTrace   /   ' + String(page).padStart(2, '0'), 390, 796, 9, true, mint, 165, 'right');
  }
  header('İnkişaf hesabatı');
  text('Mütəxəssis  ·  ' + specialist, 40, 114, 10, false, grey);
  text('Seçim  ·  ' + focus, 40, 132, 10, true);
  rect(40, 160, 515, 92, ink, 12);
  for (const [i, label, val, sub] of [
    [0, 'Bu günədək', s.dueLabel, s.due ? s.done + ' / ' + s.due + ' set' : 'Plan günü yoxdur'],
    [1, 'Bütün proqram', s.overallLabel, s.total ? s.done + ' / ' + s.total + ' set' : 'Plan yoxdur'],
    [2, 'Aktiv günlər', s.active + ' / ' + s.series.length, s.count + ' seans'],
  ]) {
    const x = 56 + 171 * i;
    text(label, x, 174, 9, true, white, 146);
    text(val, x, 192, 20, true, '#d5fa9c', 146);
    text(sub, x, 224, 9, false, white, 146);
  }
  text('Cari proqram  ·  ' + (p.program?.title || 'Təyin edilməyib'), 40, 266, 10, true);
  text(
    'Faizlər bütün proqramı, qrafiklər seçilmiş dövrü və hərəkəti əhatə edir.',
    40,
    285,
    9,
    false,
    grey,
  );
  text(
    'Əvvəlki ' + s.series.length + ' gündə ' + s.previous + ' seans qeydə alınıb.',
    40,
    302,
    9,
    false,
    grey,
  );
  const metrics = [['reps', 'Gündəlik təkrarlar', mint, '']];
  if (p.pain) metrics.push(['pain', 'Orta gündəlik ağrı', '#b95536', ' / 10']);
  if (p.span && filter) metrics.push(['span', 'Orta bucaq fərqi', '#525ba2', '°']);
  const space = Math.min(175, 395 / metrics.length);
  metrics.forEach(([k, label, color, unit], i) => {
    const y = 336 + i * space,
      h = space - 78,
      values = s.series.filter((r) => r[k] != null);
    text(label, 40, y, 12, true);
    if (!values.length) {
      text('Bu dövr üçün ölçü yoxdur.', 40, y + 28, 10, false, grey);
      return;
    }
    const last = values.at(-1),
      max = k === 'pain' ? 10 : Math.max(1, ...values.map((v) => v[k]));
    text(
      'Son qeyd  ·  ' + date(last.day) + '    ' + num(last[k]) + unit,
      260,
      y,
      10,
      true,
      color,
      295,
      'right',
    );
    const bottom = y + 36 + h,
      step = 515 / s.series.length;
    rect(40, y + 36, 515, h, pale, 4);
    s.series.forEach((r, j) => {
      if (r[k] == null) return;
      const height = Math.max(2, (h * r[k]) / max),
        w = Math.min(27, step * 0.62);
      rect(40 + step * (j + 0.5) - w / 2, bottom - height, w, height, color, 1);
    });
    text(date(s.series[0].day), 40, bottom + 5, 8, false, grey);
    text(date(s.series.at(-1).day), 405, bottom + 5, 8, false, grey, 150, 'right');
  });
  const notes = ['Boş sütun ölçü olmadığını göstərir. Sıfır dəyəri qısa xəttlə işarələnir.'];
  if (!p.pain) notes.push('Ağrı balı paylaşılmayıb.');
  if (!p.span) notes.push('Hərəkət bucağı paylaşılmayıb.');
  else if (!filter) notes.push('Bucaq qrafiki üçün paneldə bir hərəkət və tərəf seç.');
  notes.forEach((n, i) => text(n, 40, 728 + i * 15, 9, false, grey));
  header('Gündəlik göstəricilər');
  text(focus, 40, 117, 10, true);
  const columns = [
    ['Tarix', (r) => date(r.day)],
    ['Seans', (r) => r.count],
    ['Təkrar', (r) => num(r.reps)],
  ];
  if (p.pain) columns.push(['Ağrı / 10', (r) => num(r.pain)]);
  if (p.span && filter) columns.push(['Bucaq (°)', (r) => num(r.span)]);
  const width = 515 / columns.length;
  function row(y, r, i) {
    if (!r || i % 2 === 0) rect(40, y, 515, 17, r ? pale : ink);
    columns.forEach(([name, get], j) =>
      text(
        r ? get(r) : name,
        49 + j * width,
        y + 3,
        8.5,
        !r,
        r ? ink : white,
        width - 18,
        j ? 'right' : 'left',
      ),
    );
  }
  row(145);
  s.series.forEach((r, i) => row(162 + i * 17, r, i));
  let y = 174 + s.series.length * 17;
  text(
    'Tire ölçünün olmadığını bildirir. Gündəlik ortalar yalnız mövcud ölçülərə əsaslanır.',
    40,
    y,
    8.5,
    false,
    grey,
  );
  if (s.items.length) {
    y += 30;
    if (y + 85 + s.items.length * 27 > 773) {
      header('Proqram üzrə nəticələr');
      y = 130;
    }
    text('Hərəkətlər üzrə bölgü', 40, y, 13, true);
    text(
      date(p.program.start) +
        ' – ' +
        date(p.program.end) +
        '   ·   Bu günədək tamamlanan / planlaşdırılan setlər',
      40,
      y + 23,
      9,
      false,
      grey,
    );
    s.items.forEach((a, i) => {
      const pos = y + 45 + i * 27;
      if (i % 2 === 0) rect(40, pos, 515, 27, pale);
      text(i + 1 + '. ' + a.name + ' · ' + sides[a.side], 48, pos + 7, 9, false, ink, 330);
      text(
        a.done + ' / ' + a.due + '    ' + completionLabel(a.done, a.due),
        382,
        pos + 7,
        9,
        true,
        mint,
        164,
        'right',
      );
    });
    text(
      'Yalnız cari versiyada təyin olunmuş hədəfə çatan setlər sayılır.',
      40,
      y + 54 + s.items.length * 27,
      9,
      false,
      grey,
    );
  }
  doc.end();
  return output;
};
