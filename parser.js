const Parser = (() => {
  const FULL = {'０':'0','１':'1','２':'2','３':'3','４':'4','５':'5','６':'6','７':'7','８':'8','９':'9','．':'.','，':',','：':':','／':'/','－':'-','￥':'¥','\u3000':' '};
  const normalize = t => t.replace(/[０-９．，：／－￥\u3000]/g, c => FULL[c]);
  const AMOUNT = /\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?/g;
  // 1) palavras de total final; 2) "計" genérico (ex.: "計 1,234")
  const TOTAL_KEYS = [
    /合計|総計|ご請求|お会計|TOTAL|VALOR TOTAL|A PAGAR|VALOR A PAGAR/i,
    /計/
  ];
  const SKIP = /小計|subtotal|点数|個数|itens|items|消費税|税額|お預|お釣|釣|troco|dinheiro|cartão|cartao|imposto|tributo|desconto|cash|現金|ポイント/i;

  // "1.234,56" e "45,90" -> decimal BR; "1,234" (iene) e "1234" -> inteiro
  function parseAmount(s) {
    if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
    if (/^\d+,\d{2}$/.test(s)) return Number(s.replace(',', '.'));
    if (/^\d+\.\d{2}$/.test(s)) return Number(s);
    return Number(s.replace(/[.,]/g, ''));
  }

  function mkDate(y, mo, d) {
    y = +y; mo = +mo; d = +d;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const p = n => String(n).padStart(2, '0');
    return { date: `${y}-${p(mo)}-${p(d)}`, month: `${y}-${p(mo)}` };
  }

  // aceita 2026/12/30, 2026-12-30, 2026年12月30日, 30/12/2026 (BR)
  function findDate(text) {
    const t = normalize(text);
    let m = t.match(/(20\d{2})\s*[\/\-.年]\s*(\d{1,2})\s*[\/\-.月]\s*(\d{1,2})/);
    if (m) return mkDate(m[1], m[2], m[3]);
    m = t.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(20\d{2})/);
    if (m) return mkDate(m[3], m[2], m[1]);
    return null;
  }

  function findTotal(text) {
    const lines = normalize(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    for (const key of TOTAL_KEYS) {
      const vals = [];
      for (const line of lines) {
        if (!key.test(line) || SKIP.test(line)) continue;
        const nums = (line.match(AMOUNT) || []).map(parseAmount).filter(v => v > 0 && v < 1e7);
        if (nums.length) vals.push(Math.max(...nums));
      }
      if (vals.length) return vals[vals.length - 1]; // o total costuma ser a última linha
    }
    // sem palavra-chave: maior valor do texto, ignorando linhas com data
    const nums = lines.filter(l => !findDate(l))
      .flatMap(l => (l.match(AMOUNT) || []).map(parseAmount))
      .filter(v => v > 0 && v < 1e7);
    return nums.length ? Math.max(...nums) : null;
  }

  function parse(text) {
    const d = findDate(text);
    return { total: findTotal(text), date: d ? d.date : null, month: d ? d.month : null };
  }

  function monthlySums(records) {
    const out = {};
    for (const r of records) {
      const k = r.month;
      out[k] = out[k] || { month: k, count: 0, sum: 0 };
      out[k].count++;
      out[k].sum += Number(r.total) || 0;
    }
    return Object.values(out)
      .map(o => ({ ...o, sum: Math.round(o.sum * 100) / 100 }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }

  const api = { normalize, parseAmount, findTotal, findDate, parse, monthlySums };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
