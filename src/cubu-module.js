// ==================== FASE 2: CU & BU STUDIO (BLEND UNIFORMITY & CONTENT UNIFORMITY USP <905>) ====================
const CUBU_BU_DB_TAB = 'Master Metode BU';
const CUBU_CU_DB_TAB = 'Master Metode CU';
const CUBU_ASSAY_DB_TAB = 'Master Metode Assay';

const BU_METHOD_HEADERS = [
  'Nama Produk', 'Zat Aktif (Nama Standar)', 'Mode Penimbangan (vial_tare/direct_wu)',
  'Klaim Label L (mg)', 'Avg. Wt Teoritis (mg)', 'SD Max (%)', 'RSD Max (%)',
  'Mean Min (%)', 'Mean Max (%)', 'Eval Individual (YA/TIDAK)', 'Indiv Min (%)', 'Indiv Max (%)',
  'Instrumen', 'Referensi Metode', 'Basis Potensi',
  'Koreksi BM (BM1/BM2)', 'BM1 (Zat Aktif)', 'BM2 (Standar Garam/Hidrat)',
  'Ds (Pengenceran Std)', 'Du Default', 'Aturan SST JSON', 'Konfigurasi Lanjutan JSON',
  'Diperbarui Oleh', 'Waktu Update'
];

const CU_METHOD_HEADERS = [
  'Nama Produk', 'Zat Aktif (Nama Standar)', 'Metode CU (cu_assay/wv)',
  'Klaim Label L (mg)', 'Target Nilai T (%)', 'Batas L1', 'Batas L2',
  'Lower Monograph (%)', 'Upper Monograph (%)', 'WV Assay A (%)', 'WV Tare Cangkang (YA/TIDAK)',
  'Instrumen', 'Referensi Metode', 'Basis Potensi',
  'Koreksi BM (BM1/BM2)', 'BM1 (Zat Aktif)', 'BM2 (Standar Garam/Hidrat)',
  'Ds (Pengenceran Std)', 'Du Default', 'Aturan SST JSON', 'Konfigurasi Lanjutan JSON',
  'Diperbarui Oleh', 'Waktu Update'
];

const CUBU_CROSS_CACHE = { status: 'idle', items: [], error: '' };

const BU_POSITIONS = [
  { key: 'Atas Kiri', row: 0, col: 0, rank: 1, short: 'AK' },
  { key: 'Atas Tengah', row: 0, col: 1, rank: 2, short: 'AT' },
  { key: 'Atas Kanan', row: 0, col: 2, rank: 3, short: 'AKn' },
  { key: 'Tengah Kiri', row: 1, col: 0, rank: 4, short: 'TK' },
  { key: 'Tengah Tengah 1', row: 1, col: 1, rank: 5, short: 'TT1' },
  { key: 'Tengah Tengah 2', row: 1, col: 1, rank: 6, short: 'TT2' },
  { key: 'Tengah Kanan', row: 1, col: 2, rank: 7, short: 'TKn' },
  { key: 'Bawah Kiri', row: 2, col: 0, rank: 8, short: 'BK' },
  { key: 'Bawah Tengah', row: 2, col: 1, rank: 9, short: 'BT' },
  { key: 'Bawah Kanan', row: 2, col: 2, rank: 10, short: 'BKn' },
  { key: 'Dead-spot', row: 3, col: 0, rank: 11, short: 'DS' }
];

function createDefaultCubuConfig() {
  return {
    mode: 'CU', // 'CU' | 'BU'
    buWeighMode: 'vial_tare', // 'vial_tare' | 'direct_wu'
    buAvgWt: '',
    buCrit: {
      useSd: true,
      sdMax: '3.0',
      useRsd: true,
      rsdMax: '5.0',
      useMean: true,
      meanMin: '90.0',
      meanMax: '110.0',
      useIndiv: false,
      indivMin: '85.0',
      indivMax: '115.0'
    },
    cuMethod: 'cu_assay', // 'cu_assay' | 'wv'
    cuTargetT: '100.0',
    cuL1: '15.0',
    cuL2: '25.0',
    cuLowerSpec: '90.0',
    cuUpperSpec: '110.0',
    wvAssayPct: '100.0',
    wvUseTare: false,
    wvStage: '10', // '10' | '30'
    wvWeights: Array.from({ length: 10 }, (_, i) => ({ unitNo: i + 1, gross: '', tare: '', net: '' }))
  };
}

function ensureCubuCfg(p) {
  const src = p || S.params;
  if (!src.cubu || typeof src.cubu !== 'object') src.cubu = createDefaultCubuConfig();
  const def = createDefaultCubuConfig();
  for (const k of Object.keys(def)) {
    if (src.cubu[k] === undefined) src.cubu[k] = def[k];
  }
  if (!src.cubu.buCrit || typeof src.cubu.buCrit !== 'object') src.cubu.buCrit = { ...def.buCrit };
  for (const k of Object.keys(def.buCrit)) {
    if (src.cubu.buCrit[k] === undefined) src.cubu.buCrit[k] = def.buCrit[k];
  }
  const nTarget = src.cubu.wvStage === '30' ? 30 : 10;
  if (!Array.isArray(src.cubu.wvWeights)) src.cubu.wvWeights = [];
  while (src.cubu.wvWeights.length < nTarget) {
    src.cubu.wvWeights.push({ unitNo: src.cubu.wvWeights.length + 1, gross: '', tare: '', net: '' });
  }
  if (src.cubu.wvWeights.length > nTarget) {
    src.cubu.wvWeights = src.cubu.wvWeights.slice(0, nTarget);
  }
  if (!S.buVialWeights || typeof S.buVialWeights !== 'object') S.buVialWeights = {};
  return src.cubu;
}

function getBuVialObj(key) {
  S.buVialWeights = S.buVialWeights || {};
  if (!S.buVialWeights[key]) S.buVialWeights[key] = { gross: '', tare: '', wu: '' };
  return S.buVialWeights[key];
}

function createDefaultAnalyteProfile(partial = {}) {
  return {
    id: partial.id || ('an_' + Math.random().toString(36).slice(2, 8)),
    name: partial.name || 'Komponen 1',
    stdSource: partial.stdSource || '',
    stdDbKey: partial.stdDbKey || '',
    stdName: partial.stdName || partial.name || '',
    stdLsa: partial.stdLsa || '',
    stdPotency: partial.stdPotency || '',
    stdBasis: partial.stdBasis || 'as is basis',
    stdWaterContent: partial.stdWaterContent || '',
    useMr: Boolean(partial.useMr),
    mrActive: partial.mrActive || '',
    mrWs: partial.mrWs || '',
    stdEd: partial.stdEd || '',
    stdManufacturer: partial.stdManufacturer || '',
    stdWs: partial.stdWs || '',
    ds: partial.ds || '',
    du: partial.du || '',
    avgWt: partial.avgWt || '',
    labelClaim: partial.labelClaim || '',
    cuTargetT: partial.cuTargetT || '100.0',
    cuL1: partial.cuL1 || '15.0',
    cuL2: partial.cuL2 || '25.0',
    specMin: partial.specMin || '90.0',
    specMax: partial.specMax || '110.0',
    critRsdMax: partial.critRsdMax || '2.0',
    critBsMin: partial.critBsMin || '98.0',
    critBsMax: partial.critBsMax || '102.0',
    calib: partial.calib || createDefaultCalibConfig(),
    sstRules: Array.isArray(partial.sstRules) ? partial.sstRules.map(r => ({ ...r })) : null,
    _stdDbItem: partial._stdDbItem || null
  };
}

function createBlankParams() {
  return {
    analysisDate: '',
    scientist: '',
    stdSource: '',
    stdDbKey: '',
    stdName: '',
    stdLsa: '',
    stdPotency: '',
    stdBasis: 'as is basis',
    stdWaterContent: '',
    useMr: false,
    mrActive: '',
    mrWs: '',
    stdEd: '',
    stdManufacturer: '',
    sampleName: '',
    sampleBatch: '',
    sampleMfgDate: '',
    sampleEd: '',
    sampleManufacturer: '',
    projectName: '',
    methodRef: '',
    quantMode: 'external_std',
    scenarioHint: 'auto',
    peakMode: 'auto',
    isCompoundName: '',
    isStdConc: '',
    showIsomerRatio: false,
    dosageMode: 'unit',
    labelClaim: '',
    labelVolBasis: '1',
    liquidWuUnit: 'g',
    defaultDs: '',
    defaultDu: '',
    defaultUnits: '1',
    defaultVu: '',
    autoFillDu: true,
    critRsdMax: '2.0',
    critBsMin: '98.0',
    critBsMax: '102.0',
    specMin: '90.0',
    specMax: '110.0',
    evalTailing: true,
    critTailSource: 'mean',
    critTailMin: '0.8',
    critTailMax: '1.5',
    evalPlates: true,
    critPlatesMin: '2000',
    sstRules: [
      { id: 'sst_std_rsd', source: 'std', sourceMatch: '', param: 'rsd', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' },
      { id: 'sst_std_tail', source: 'std', sourceMatch: '', param: 'tail', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' },
      { id: 'sst_std_plates', source: 'std', sourceMatch: '', param: 'plates', op: 'min', min: '2000', max: '', manualVal: '', customLabel: '' }
    ],
    _stdDbItem: null,
    _methodDbMeta: null,
    analytes: [],
    compoundConfig: {},
    calib: createDefaultCalibConfig(),
    vierordt: createDefaultVierordtConfig(),
    cubu: createDefaultCubuConfig()
  };
}

function detectBuPosition(nameStr) {
  const n = String(nameStr || '').trim();
  const low = n.toLowerCase();
  if (/\b(?:dead\s*[-_]?\s*spot|sudut|blind)\b/i.test(low) || /\bds\b/i.test(low)) {
    return BU_POSITIONS[10];
  }
  const hasAtas = /\b(?:atas|top|upper|u)\b/i.test(low) || /\bat\b/i.test(low);
  const hasBawah = /\b(?:bawah|bottom|lower|bot)\b/i.test(low) || /\bbw\b/i.test(low);
  const hasTengahV = /\b(?:tengah|mid|middle|center)\b/i.test(low);

  if (/\b(?:ak|atas\s*[-_]?\s*kiri|top\s*left)\b/i.test(low)) return BU_POSITIONS[0];
  if (/\b(?:at|atas\s*[-_]?\s*tengah|top\s*(?:mid|center))\b/i.test(low)) return BU_POSITIONS[1];
  if (/\b(?:akn|atas\s*[-_]?\s*kanan|top\s*right)\b/i.test(low)) return BU_POSITIONS[2];

  if (/\b(?:tk|tengah\s*[-_]?\s*kiri|mid\s*left)\b/i.test(low)) return BU_POSITIONS[3];
  if (/\b(?:tt\s*[-_#]?\s*1|tengah\s*[-_]?\s*tengah\s*[-_#]?\s*1|center\s*1)\b/i.test(low)) return BU_POSITIONS[4];
  if (/\b(?:tt\s*[-_#]?\s*2|tengah\s*[-_]?\s*tengah\s*[-_#]?\s*2|center\s*2)\b/i.test(low)) return BU_POSITIONS[5];
  if (/\b(?:tt|tengah\s*[-_]?\s*tengah)\b/i.test(low)) return BU_POSITIONS[4];
  if (/\b(?:tkn|tengah\s*[-_]?\s*kanan|mid\s*right)\b/i.test(low)) return BU_POSITIONS[6];

  if (/\b(?:bk|bawah\s*[-_]?\s*kiri|bot(?:tom)?\s*left)\b/i.test(low)) return BU_POSITIONS[7];
  if (/\b(?:bt|bawah\s*[-_]?\s*tengah|bot(?:tom)?\s*(?:mid|center))\b/i.test(low)) return BU_POSITIONS[8];
  if (/\b(?:bkn|bawah\s*[-_]?\s*kanan|bot(?:tom)?\s*right)\b/i.test(low)) return BU_POSITIONS[9];

  if (hasAtas && /\bkiri\b/i.test(low)) return BU_POSITIONS[0];
  if (hasAtas && /\bkanan\b/i.test(low)) return BU_POSITIONS[2];
  if (hasAtas) return BU_POSITIONS[1];
  if (hasBawah && /\bkiri\b/i.test(low)) return BU_POSITIONS[7];
  if (hasBawah && /\bkanan\b/i.test(low)) return BU_POSITIONS[9];
  if (hasBawah) return BU_POSITIONS[8];
  if (hasTengahV && /\bkiri\b/i.test(low)) return BU_POSITIONS[3];
  if (hasTengahV && /\bkanan\b/i.test(low)) return BU_POSITIONS[6];
  return null;
}

function classifyAssayRow(rawName, fileName = '', contextHint = null) {
  const n = String(rawName || '').trim();
  const low = n.toLowerCase();
  const fLow = String(fileName || '').toLowerCase();
  const cubu = ensureCubuCfg(S.params || createBlankParams());
  const mode = cubu.mode || 'CU';

  const ov = S.sessionAiNameMap[`${fileName}::${rawName}`] || S.sessionAiNameMap[rawName];
  if (ov) {
    if (ov.type === 'ignore') return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'uks') return { kind: 'uks', setName: ov.setName || 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'std') return { kind: 'std', stdName: ov.stdName || 'Standar', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'bsMid' || ov.type === 'bsEnd') return { kind: ov.type, stdName: ov.stdName || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'sample') {
      return {
        kind: 'sample',
        groupName: ov.groupName || (mode === 'BU' ? 'Mixing Awal' : 'Content Uniformity'),
        pointName: ov.pointName || 'Utama',
        repNo: ov.repNo || 1,
        repLabel: ov.repLabel || `Unit ${ov.repNo || 1}`
      };
    }
  }

  const isBlankFile = /\b(?:blank|blko|blk)\b/i.test(fLow);
  if (/\b(?:blank|blko|blk|pelarut|mobile\s*phase|solv(?:ent)?|wash|equilib)\b/i.test(low) || (!n && isBlankFile)) {
    return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  if (/\b(?:uks|sst|system\s*suit|suitability|kesesuaian|sensitivity|loq)\b/i.test(low)) {
    return { kind: 'uks', setName: /\bsst\b|suitability/i.test(low) ? 'SST' : 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }
  if (/\b(?:bs\s*mid|bracketing\s*mid|std\s*mid|mid\s*std)\b/i.test(low)) {
    return { kind: 'bsMid', stdName: '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }
  if (/\b(?:bs\s*end|bracketing\s*end|std\s*end|end\s*std)\b/i.test(low)) {
    return { kind: 'bsEnd', stdName: '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  const explicitStdWord = /\b(?:std|standard|standar|baku|cal|kalibrasi|kurva|level|lvl|stock|ws|rs)\b/i.test(low);
  const explicitSampleWord = /\b(?:samp(?:el|le)|mixing|atas|tengah|bawah|dead\s*spot|core|coat|unit\s*\d+)\b/i.test(low);
  const isStdRow = explicitStdWord
    ? !/\b(?:samp(?:el|le)|mixing|atas|bawah|dead\s*spot)\b/i.test(low)
    : (/\b(?:std|standar|standard|cal|kurva)\b/i.test(fLow) && !explicitSampleWord && !/\b(?:cu\s*\d+|u\d+)\b/i.test(low));
  if (isStdRow) {
    const compTag = contextHint?.compound || '';
    const stdNm = compTag ? `Standar ${compTag}` : `Standar ${mode}`;
    return { kind: 'std', stdName: stdNm, groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  if (mode === 'BU') {
    let groupName = 'Mixing Awal';
    if (/\b(?:akhir|final|end\s*mix)\b/i.test(n) || /\b(?:mixing\s*akhir)\b/i.test(fLow)) {
      groupName = 'Mixing Akhir';
    } else if (/\b(?:awal|init(?:ial)?|start\s*mix)\b/i.test(n) || /\b(?:mixing\s*awal)\b/i.test(fLow)) {
      groupName = 'Mixing Awal';
    } else {
      const bNo = extractBatchFromString(n) || extractBatchFromString(fileName);
      if (bNo) groupName = `Mixing ${bNo}`;
    }

    const pos = detectBuPosition(n);
    let repNo = pos ? pos.rank : 1;
    let repLabel = pos ? pos.key : n;
    if (!pos) {
      const mNum = n.match(/(?:^|[\s_\-#])(\d{1,2})\b/);
      if (mNum) {
        const idx = parseInt(mNum[1], 10);
        if (idx >= 1 && idx <= BU_POSITIONS.length) {
          repNo = idx;
          repLabel = BU_POSITIONS[idx - 1].key;
        }
      }
    }
    return { kind: 'sample', groupName, pointName: 'Utama', posKey: repLabel, posMeta: pos, repNo, repLabel };
  }

  // CU Mode: Core vs Coat vs Content Uniformity + Unit Index 1..30
  let groupName = 'Content Uniformity';
  if (/\b(?:core|inti)\b/i.test(n) || /\b(?:core|inti)\b/i.test(fLow)) groupName = 'Sampel Core';
  else if (/\b(?:coat|salut)\b/i.test(n) || /\b(?:coat|salut)\b/i.test(fLow)) groupName = 'Sampel Coat';
  else {
    const bNo = extractBatchFromString(n) || extractBatchFromString(fileName);
    if (bNo) groupName = `Batch ${bNo}`;
  }

  let repNo = 0;
  const uM = n.match(/\b(?:unit|cu|u|tab(?:let)?|kap(?:let|sul)?|samp(?:el|le)?)\s*[-_#]?\s*(\d{1,2})\b/i)
    || n.match(/\((\d{1,2})\)/)
    || n.match(/(?:^|[\s_\-#])(\d{1,2})(?:\s*(?:rep\d*|r\d*))?$/i);
  if (uM) {
    const cand = parseInt(uM[1], 10);
    if (cand >= 1 && cand <= 30) repNo = cand;
  }
  if (!repNo) repNo = 1;
  return { kind: 'sample', groupName, pointName: 'Utama', repNo, repLabel: `Unit ${repNo}` };
}

function buildAssayModel() {
  const activeFiles = (S.files || []).filter(f => f && !isFileIgnored(f.name));
  const rawRows = [];
  activeFiles.forEach(f => {
    const rows = fileRows(f);
    rows.forEach((r, idx) => {
      const rowKey = `${f.name}::${idx}`;
      const ed = (S.rowEdits && S.rowEdits[rowKey]) || {};
      rawRows.push({
        ...r,
        rowKey,
        file: f.name,
        idx,
        name: ed.name !== undefined ? ed.name : r.name,
        compound: ed.compound !== undefined ? ed.compound : (r.compound || ''),
        rt: ed.rt !== undefined ? toNum(ed.rt) : toNum(r.rt),
        area: ed.area !== undefined ? toNum(ed.area) : toNum(r.area),
        area2: ed.area2 !== undefined ? toNum(ed.area2) : toNum(r.area2),
        tail: ed.tail !== undefined ? toNum(ed.tail) : toNum(r.tail),
        res: ed.res !== undefined ? toNum(ed.res) : toNum(r.res),
        pv: ed.pv !== undefined ? toNum(ed.pv) : toNum(r.pv),
        plates: ed.plates !== undefined ? toNum(ed.plates) : toNum(r.plates),
        vRole: getVierordtFileRole(f.name)
      });
    });
  });

  const p = S.params || (S.params = createBlankParams());
  const cubu = ensureCubuCfg(p);
  if (p.quantMode === 'vierordt' && Array.isArray(p.vierordt?.manualSamples)) {
    p.vierordt.manualSamples.forEach((ms, mi) => {
      const rk = `vierordt_manual_${mi}`;
      const ed = (S.rowEdits && S.rowEdits[rk]) || {};
      rawRows.push({
        rowKey: rk, file: 'Manual 2λ',
        name: ed.name !== undefined ? ed.name : (ms.name || `Unit ${mi + 1}`),
        compound: '', area: ed.area !== undefined ? toNum(ed.area) : toNum(ms.a1),
        area2: ed.area2 !== undefined ? toNum(ed.area2) : toNum(ms.a2),
        rt: NaN, tail: NaN, res: NaN, pv: NaN, plates: NaN, vRole: 'both'
      });
    });
  }

  // Metadata autofill (only when empty)
  const metaDates = [];
  activeFiles.forEach(f => {
    const m = f.meta || {};
    if (m.runDate) metaDates.push(m.runDate);
    if (Array.isArray(m.runDates)) metaDates.push(...m.runDates);
    if (!p.scientist && m.operator) p.scientist = m.operator;
    if (!p.stdName && m.compound) p.stdName = m.compound;
    if (!p.sampleBatch) {
      const bf = extractBatchFromString(f.name);
      if (bf) p.sampleBatch = bf;
    }
  });
  if (!p.analysisDate && metaDates.length) p.analysisDate = fmtDateRangeID(metaDates);

  // Vierordt L1/L2 file pairing
  let workingRows = rawRows;
  const hasL1 = rawRows.some(r => r.vRole === 'l1');
  const hasL2 = rawRows.some(r => r.vRole === 'l2');
  if (p.quantMode === 'vierordt' && (hasL1 || hasL2)) {
    const byInj = new Map();
    rawRows.forEach(r => {
      if (r.vRole === 'both') { byInj.set(`both::${r.rowKey}`, r); return; }
      const k = normInjBaseName(r.name);
      if (!byInj.has(k)) byInj.set(k, { ...r });
      const cur = byInj.get(k);
      if (r.vRole === 'l1') cur.area = r.area;
      else if (r.vRole === 'l2') cur.area2 = r.area;
    });
    workingRows = [...byInj.values()];
  }

  const cmpNames = [...new Set(workingRows.map(r => String(r.compound || '').trim()).filter(Boolean))];
  const detectedCompounds = cmpNames;
  let isCompoundName = '';
  let nonIsCompounds = [...cmpNames];
  if (cmpNames.length >= 2) {
    const manualIs = p.isCompoundName || cmpNames.find(c => getCompoundCfg(c)?.role === 'is');
    if (manualIs && cmpNames.includes(manualIs)) {
      isCompoundName = manualIs;
      nonIsCompounds = cmpNames.filter(c => c !== isCompoundName);
    } else {
      const autoIs = cmpNames.find(c => /\b(?:is|internal\s*std|baku\s*dalam)\b/i.test(c));
      if (autoIs && (p.peakMode === 'is' || p.peakMode === 'auto')) {
        isCompoundName = autoIs;
        nonIsCompounds = cmpNames.filter(c => c !== autoIs);
      }
    }
  }
  const effectivePeakMode = p.peakMode !== 'auto'
    ? p.peakMode
    : (isCompoundName && nonIsCompounds.length === 1 ? 'is' : (nonIsCompounds.length >= 2 ? 'fdc' : 'single'));
  const isActive = effectivePeakMode === 'is' && Boolean(isCompoundName);
  const sumActive = effectivePeakMode === 'sum_peaks' && cmpNames.length >= 2;
  const isFdc = (effectivePeakMode === 'fdc' && nonIsCompounds.length >= 2) || (p.analytes && p.analytes.length >= 2 && p.quantMode !== 'vierordt');

  function assemblePartition(rowsList, stdFallbackLabel = `Standar ${cubu.mode}`, contextHint = null) {
    const uksMap = new Map();
    const stdMap = new Map();
    const groupMap = new Map();
    const unassigned = [];

    (S.manualUksRows || []).forEach((mr, mi) => {
      if (!uksMap.has('UKS')) uksMap.set('UKS', { id: 'uks_UKS', name: 'UKS', file: 'Manual', sourceFiles: [], rows: [] });
      uksMap.get('UKS').rows.push({ ...mr, rowKey: mr.rowKey || `manual_uks_${mi}`, name: mr.name || `UKS Manual ${mi + 1}` });
    });

    if (Array.isArray(S.manualStdRows) && S.manualStdRows.length) {
      const sName = stdFallbackLabel;
      stdMap.set(sName, { id: `std_${sName.replace(/[^A-Za-z0-9]+/g, '_')}`, name: sName, file: 'Manual', sourceFiles: [], stdRows: [...S.manualStdRows], bsMidRows: [], bsEndRows: [] });
    }

    rowsList.forEach(r => {
      const cls = classifyAssayRow(r.name, r.file, contextHint);
      if (cls.kind === 'ignore') return;
      if (cls.kind === 'uks') {
        const key = cls.setName || 'UKS';
        if (!uksMap.has(key)) uksMap.set(key, { id: `uks_${key}`, name: key, file: r.file, sourceFiles: [], compound: r.compound, rows: [] });
        const uObj = uksMap.get(key);
        if (r.file && !uObj.sourceFiles.includes(r.file)) uObj.sourceFiles.push(r.file);
        uObj.rows.push(r);
        return;
      }
      if (cls.kind === 'std' || cls.kind === 'bsMid' || cls.kind === 'bsEnd') {
        const sName = cls.stdName || stdFallbackLabel;
        if (!stdMap.has(sName)) {
          stdMap.set(sName, { id: `std_${sName.replace(/[^A-Za-z0-9]+/g, '_')}`, name: sName, file: r.file, sourceFiles: [], stdRows: [], bsMidRows: [], bsEndRows: [] });
        }
        const st = stdMap.get(sName);
        if (r.file && !st.sourceFiles.includes(r.file)) st.sourceFiles.push(r.file);
        if (cls.kind === 'bsMid') st.bsMidRows.push(r);
        else if (cls.kind === 'bsEnd') st.bsEndRows.push(r);
        else st.stdRows.push(r);
        return;
      }
      if (cls.kind === 'sample') {
        const gKey = cls.groupName || (cubu.mode === 'BU' ? 'Mixing Awal' : 'Content Uniformity');
        if (!groupMap.has(gKey)) {
          const gid = `grp_${gKey.replace(/[^A-Za-z0-9]+/g, '_')}`;
          groupMap.set(gKey, { id: gid, name: gKey, origName: gKey, stdId: '', pointsMap: new Map(), file: r.file, sourceFiles: [] });
        }
        const g = groupMap.get(gKey);
        if (r.file && !g.sourceFiles.includes(r.file)) g.sourceFiles.push(r.file);
        const ptKey = cls.pointName || 'Utama';
        if (!g.pointsMap.has(ptKey)) {
          g.pointsMap.set(ptKey, { id: `${g.id}::${ptKey}`, name: ptKey, reps: [] });
        }
        g.pointsMap.get(ptKey).reps.push({
          ...r,
          repNo: cls.repNo || 1,
          repLabel: cls.repLabel || `Unit ${cls.repNo || 1}`,
          posKey: cls.posKey || cls.repLabel || `Pos ${cls.repNo || 1}`,
          posMeta: cls.posMeta || null
        });
        return;
      }
      unassigned.push(r);
    });

    (S.customGroups || []).forEach(cg => {
      const gKey = cg.name || (cubu.mode === 'BU' ? 'Mixing Awal' : 'Content Uniformity');
      if (!groupMap.has(gKey)) {
        groupMap.set(gKey, { id: cg.id || `grp_${gKey}`, name: gKey, origName: gKey, stdId: '', pointsMap: new Map(), file: 'Manual', sourceFiles: [] });
      }
      const g = groupMap.get(gKey);
      (cg.points || []).forEach(cp => {
        const ptKey = cp.name || 'Utama';
        if (!g.pointsMap.has(ptKey)) g.pointsMap.set(ptKey, { id: `${g.id}::${ptKey}`, name: ptKey, reps: [] });
        const pt = g.pointsMap.get(ptKey);
        if (!pt.reps.length) {
          const isBu = cubu.mode === 'BU';
          const nU = Math.max(1, Number(cp.nReps) || (isBu ? 10 : 10));
          for (let i = 1; i <= nU; i++) {
            const posMeta = isBu ? BU_POSITIONS[i - 1] : null;
            const label = posMeta ? posMeta.key : `Unit ${i}`;
            const rk = `manual::${g.id}::${ptKey}::${i}`;
            const ed = (S.rowEdits && S.rowEdits[rk]) || {};
            pt.reps.push({
              rowKey: rk, name: label, file: 'Manual',
              area: ed.area !== undefined ? toNum(ed.area) : NaN,
              area2: ed.area2 !== undefined ? toNum(ed.area2) : NaN,
              rt: NaN, tail: NaN, plates: NaN,
              repNo: i, repLabel: label, posKey: label, posMeta
            });
          }
        }
      });
    });

    const stdSets = [...stdMap.values()];
    const firstStdId = stdSets[0] ? stdSets[0].id : '';
    const groups = [...groupMap.values()].map(g => {
      const chosenStd = (S.groupStdMap && S.groupStdMap[g.id] && stdSets.find(s => s.id === S.groupStdMap[g.id]))
        ? S.groupStdMap[g.id] : firstStdId;
      const points = [...g.pointsMap.values()];
      points.forEach(pt => pt.reps.sort((a, b) => (a.repNo || 0) - (b.repNo || 0)));
      return { id: g.id, name: g.name, origName: g.origName, file: g.file, sourceFiles: g.sourceFiles || [], stdId: chosenStd, points };
    });
    return { uksSets: [...uksMap.values()], stdSets, groups, unassigned };
  }

  let modelRows = workingRows;
  if (isActive && isCompoundName) {
    const targetName = nonIsCompounds[0] || '';
    const byInj = new Map();
    workingRows.forEach(r => {
      const ik = `${r.file}::${normInjBaseName(r.name)}`;
      if (!byInj.has(ik)) byInj.set(ik, { main: null, isRow: null });
      const slot = byInj.get(ik);
      if (r.compound === isCompoundName) slot.isRow = r;
      else if (!targetName || r.compound === targetName || !slot.main) slot.main = r;
    });
    modelRows = [];
    for (const sl of byInj.values()) {
      if (!sl.main) continue;
      const isA = sl.isRow ? toNum(sl.isRow.area) : NaN;
      modelRows.push({
        ...sl.main, isArea: isA,
        respVal: (isFinite(toNum(sl.main.area)) && isFinite(isA) && isA > 0) ? (toNum(sl.main.area) / isA) : NaN
      });
    }
  } else if (sumActive) {
    const byInj = new Map();
    workingRows.forEach(r => {
      const ik = `${r.file}::${normInjBaseName(r.name)}`;
      if (!byInj.has(ik)) byInj.set(ik, []);
      byInj.get(ik).push(r);
    });
    modelRows = [];
    for (const arr of byInj.values()) {
      const base = arr[0];
      const totalA = arr.reduce((s, x) => s + (isFinite(toNum(x.area)) ? toNum(x.area) : 0), 0);
      const breakdown = arr.map(x => ({ compound: x.compound || x.name, area: toNum(x.area), pctShare: totalA > 0 ? (toNum(x.area) / totalA) * 100 : NaN }));
      modelRows.push({ ...base, area: totalA, peakBreakdown: breakdown });
    }
  }

  let mainPart = assemblePartition(modelRows);
  let analyteModels = [];
  if (isFdc) {
    const activeCmps = nonIsCompounds.length >= 2 ? nonIsCompounds : (p.analytes.length >= 2 ? p.analytes.map(a => a.name) : ['Zat Aktif 1', 'Zat Aktif 2']);
    if (!Array.isArray(p.analytes) || p.analytes.length < activeCmps.length) {
      p.analytes = activeCmps.map((cn, idx) => createDefaultAnalyteProfile({
        ...(p.analytes[idx] || {}), name: cn, stdName: (p.analytes[idx] && p.analytes[idx].stdName) || cn
      }));
    }
    analyteModels = p.analytes.map((prof, idx) => {
      const rowsForA = workingRows.filter(r => !r.compound ? idx === 0 : r.compound.toLowerCase() === String(prof.name || '').toLowerCase());
      const part = assemblePartition(rowsForA.length ? rowsForA : workingRows, `Standar ${prof.name}`, { compound: prof.name });
      return { profile: prof, ...part };
    });
    if (analyteModels[0]) mainPart = { ...analyteModels[0] };
  }

  let calibSuggestion = null;
  if (mainPart.stdSets[0] && mainPart.stdSets[0].stdRows.length >= 3) {
    const areas = fin(mainPart.stdSets[0].stdRows.map(r => toNum(r.area)));
    const mn = Math.min(...areas), mx = Math.max(...areas);
    if (areas.length >= 3 && mn > 0 && (mx / mn) >= 1.8) {
      const levels = syncCalibLevelsFromStdRows(p.calib, mainPart.stdSets[0], isActive);
      if (levels.length >= 3) calibSuggestion = { levelCount: levels.length, ratio: mx / mn };
    }
  }

  return {
    uksSets: mainPart.uksSets, stdSets: mainPart.stdSets, groups: mainPart.groups, unassigned: mainPart.unassigned,
    isFdc, analyteModels, detectedCompounds, effectivePeakMode, isActive, sumActive, isCompoundName, calibSuggestion, conflicts: []
  };
}

// ==================== EXACT USP <905> / FI VI <911> AV ENGINE ====================
function computeUsp905Av(vals, { T = 100.0, L1 = 15.0, L2 = 25.0 } = {}) {
  const arr = fin(vals);
  const n = arr.length;
  if (n < 2) {
    return {
      valid: false, n, mean: arr[0] ?? NaN, sd: NaN, rsd: NaN, min: arr[0] ?? NaN, max: arr[0] ?? NaN,
      T, L1, L2, M: NaN, k: n >= 30 ? 2.0 : 2.4, caseLabel: 'Menunggu Data',
      avRaw: NaN, avRounded: NaN, minAllowed: NaN, maxAllowed: NaN, outlierIndices: [],
      stage: 'Tahap 1', pass: null, statusText: 'Menunggu Minimal 10 Unit Data', nextStep: ''
    };
  }
  const Xbar = mean(arr);
  const s = sdev(arr);
  const rsd = rsdPct(arr);
  const mn = Math.min(...arr);
  const mx = Math.max(...arr);

  let M = Xbar;
  let caseLabel = '';
  if (T <= 101.5) {
    if (Xbar < 98.5) { M = 98.5; caseLabel = 'Case 1a (T ≤ 101,5; X̄ < 98,5 → M = 98,5)'; }
    else if (Xbar > 101.5) { M = 101.5; caseLabel = 'Case 1c (T ≤ 101,5; X̄ > 101,5 → M = 101,5)'; }
    else { M = Xbar; caseLabel = 'Case 1b (T ≤ 101,5; 98,5 ≤ X̄ ≤ 101,5 → M = X̄)'; }
  } else {
    if (Xbar < 98.5) { M = 98.5; caseLabel = `Case 2a (T = ${fmt(T, 1)} > 101,5; X̄ < 98,5 → M = 98,5)`; }
    else if (Xbar > T) { M = T; caseLabel = `Case 2c (T = ${fmt(T, 1)} > 101,5; X̄ > T → M = T)`; }
    else { M = Xbar; caseLabel = `Case 2b (T = ${fmt(T, 1)} > 101,5; 98,5 ≤ X̄ ≤ T → M = X̄)`; }
  }

  const k = n >= 30 ? 2.0 : 2.4;
  const avRaw = Math.abs(M - Xbar) + k * s;
  const avRounded = Math.round((avRaw + 1e-12) * 10) / 10;
  const minAllowed = (1 - 0.01 * L2) * M;
  const maxAllowed = (1 + 0.01 * L2) * M;
  const outlierIndices = [];
  arr.forEach((v, idx) => {
    if (v < minAllowed - 1e-9 || v > maxAllowed + 1e-9) outlierIndices.push(idx);
  });

  if (n === 10) {
    const pass = avRounded <= L1;
    return {
      valid: true, n, mean: Xbar, sd: s, rsd, min: mn, max: mx, T, L1, L2, M, k, caseLabel,
      avRaw, avRounded, minAllowed, maxAllowed, outlierIndices,
      stage: 'Tahap 1 (n=10)', pass,
      statusText: pass ? `MEMENUHI SYARAT TAHAP 1 (AV = ${fmt(avRounded, 1)} ≤ L1 = ${fmt(L1, 1)})`
        : `TIDAK MEMENUHI TAHAP 1 (AV = ${fmt(avRounded, 1)} > L1 = ${fmt(L1, 1)})`,
      nextStep: pass ? '' : 'Lanjutkan ke Tahap 2 (tambah 20 unit lagi, total n = 30)'
    };
  }
  if (n >= 30) {
    const pass = avRounded <= L1 && outlierIndices.length === 0;
    return {
      valid: true, n, mean: Xbar, sd: s, rsd, min: mn, max: mx, T, L1, L2, M, k, caseLabel,
      avRaw, avRounded, minAllowed, maxAllowed, outlierIndices,
      stage: `Tahap 2 (n=${n})`, pass,
      statusText: pass
        ? `MEMENUHI SYARAT TAHAP 2 (AV = ${fmt(avRounded, 1)} ≤ ${fmt(L1, 1)} & seluruh unit dalam [${fmt(minAllowed, 1)}–${fmt(maxAllowed, 1)}%])`
        : `TIDAK MEMENUHI TAHAP 2 (${avRounded > L1 ? `AV ${fmt(avRounded, 1)} > ${fmt(L1, 1)}` : `${outlierIndices.length} unit di luar rentang L2`})`,
      nextStep: ''
    };
  }
  return {
    valid: true, n, mean: Xbar, sd: s, rsd, min: mn, max: mx, T, L1, L2, M, k, caseLabel,
    avRaw, avRounded, minAllowed, maxAllowed, outlierIndices,
    stage: n < 10 ? `Tahap 1 Parsial (${n}/10)` : `Tahap 2 Parsial (${n}/30)`,
    pass: null,
    statusText: `Data Belum Lengkap (${n} unit — AV sementara ${fmt(avRounded, 1)})`,
    nextStep: n < 10 ? `Tambahkan ${10 - n} unit untuk evaluasi Tahap 1 (n=10)` : `Tambahkan ${30 - n} unit untuk evaluasi Tahap 2 (n=30)`
  };
}

function evaluateBuAcceptance(vals, buCrit) {
  const arr = fin(vals);
  const avg = mean(arr), sd = sdev(arr), rsd = rsdPct(arr);
  const mn = arr.length ? Math.min(...arr) : NaN;
  const mx = arr.length ? Math.max(...arr) : NaN;
  const c = buCrit || {};
  const checks = [];
  if (c.useSd !== false) {
    const lim = toNum(c.sdMax) || 3.0;
    const pass = isFinite(sd) ? sd <= lim : null;
    checks.push({ parameter: 'SD (% Kadar)', resultText: isFinite(sd) ? `${fmt(sd, 2)}%` : '–', criteriaText: `≤ ${fmt(lim, 1)}%`, pass, kind: 'bu_sd' });
  }
  if (c.useRsd !== false) {
    const lim = toNum(c.rsdMax) || 5.0;
    const pass = isFinite(rsd) ? rsd <= lim : null;
    checks.push({ parameter: '%RSD', resultText: isFinite(rsd) ? `${fmt(rsd, 2)}%` : '–', criteriaText: `≤ ${fmt(lim, 1)}%`, pass, kind: 'bu_rsd' });
  }
  if (c.useMean !== false) {
    const lo = toNum(c.meanMin) || 90.0, hi = toNum(c.meanMax) || 110.0;
    const pass = isFinite(avg) ? (avg >= lo && avg <= hi) : null;
    checks.push({ parameter: 'Rata-rata Kadar', resultText: isFinite(avg) ? `${fmt(avg, 2)}%` : '–', criteriaText: `${fmt(lo, 1)}–${fmt(hi, 1)}%`, pass, kind: 'bu_mean' });
  }
  if (c.useIndiv) {
    const lo = toNum(c.indivMin) || 85.0, hi = toNum(c.indivMax) || 115.0;
    const fails = arr.filter(v => v < lo || v > hi).length;
    const pass = arr.length ? fails === 0 : null;
    checks.push({ parameter: 'Kadar Individu', resultText: arr.length ? `${fmt(mn, 1)}–${fmt(mx, 1)}% (${fails} di luar)` : '–', criteriaText: `${fmt(lo, 1)}–${fmt(hi, 1)}%`, pass, kind: 'bu_indiv' });
  }
  const hasAny = checks.some(x => x.pass !== null);
  const allPass = hasAny ? (checks.some(x => x.pass === false) ? false : true) : null;
  return { avg, sd, rsd, min: mn, max: mx, n: arr.length, checks, pass: allPass };
}

function solveWvStandalone(p, cubu) {
  const nTarget = cubu.wvStage === '30' ? 30 : 10;
  const A = toNum(cubu.wvAssayPct);
  const rows = (cubu.wvWeights || []).slice(0, nTarget);
  const validW = [];
  const rawUnits = rows.map((rw, idx) => {
    const g = toNum(rw.gross), t = toNum(rw.tare), netDirect = toNum(rw.net);
    const wi = cubu.wvUseTare ? ((isFinite(g) && isFinite(t) && g > t) ? (g - t) : NaN) : netDirect;
    if (isFinite(wi) && wi > 0) validW.push(wi);
    return { unitNo: rw.unitNo || (idx + 1), gross: g, tare: t, net: wi, raw: rw };
  });
  const Wbar = mean(validW);
  const unitCells = rawUnits.map(u => {
    const xi = (isFinite(u.net) && u.net > 0 && isFinite(Wbar) && Wbar > 0 && isFinite(A)) ? (u.net * A / Wbar) : NaN;
    return { ...u, rep: { name: `Unit ${u.unitNo}`, area: u.net }, area: u.net, pctKadar: xi };
  });
  const vals = fin(unitCells.map(c => c.pctKadar));
  const avRes = computeUsp905Av(vals, {
    T: toNum(cubu.cuTargetT) || 100,
    L1: toNum(cubu.cuL1) || 15,
    L2: toNum(cubu.cuL2) || 25
  });
  const criteriaRows = [{
    component: 'Weight Variation',
    componentGroup: 'Weight Variation',
    parameter: `AV USP <905> (${avRes.stage})`,
    resultText: isFinite(avRes.avRounded) ? `AV = ${fmt(avRes.avRounded, 1)} (X̄=${fmt(avRes.mean, 2)}%, s=${fmt(avRes.sd, 2)}%)` : '–',
    criteriaText: `AV ≤ ${fmt(avRes.L1, 1)}`,
    pass: avRes.pass,
    kind: 'cu_av'
  }];
  return {
    analyteName: p.sampleName || 'Weight Variation',
    profile: p,
    cubuMode: 'CU',
    cuMethod: 'wv',
    quantMode: 'wv',
    pot: computeEffectivePotency(p),
    stdStatsMap: {},
    Wbar,
    wvAssayPct: A,
    groupResults: [{ group: { id: 'grp_wv', name: 'Weight Variation', origName: 'Weight Variation' }, stdSt: null, groupMeta: {}, unitCells, avRes, stats: avRes }],
    avRes,
    criteriaRows,
    overallMean: avRes.mean,
    overallSd: avRes.sd,
    overallRsd: avRes.rsd,
    allPass: avRes.pass !== false
  };
}

function computeVierordtResults(model, p, uksStatsMap) {
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') return solveWvStandalone(p, cubu);
  const v = p.vierordt || createDefaultVierordtConfig();
  const potX = computeEffectivePotency(v.stdX || p);
  const potY = computeEffectivePotency(v.stdY || p);
  const bLen = toNum(v.pathLength) || 1;
  const blk1 = toNum(v.blank1) || 0, blk2 = toNum(v.blank2) || 0;
  let aX1 = toNum(v.ax1), aX2 = toNum(v.ax2), aY1 = toNum(v.ay1), aY2 = toNum(v.ay2);
  if (v.absSource !== 'manual_a1pct') {
    const cX = (toNum(v.stdX?.ws) > 0 && toNum(v.stdX?.ds) > 0 && isFinite(potX.pEff)) ? (toNum(v.stdX.ws) / toNum(v.stdX.ds)) * (potX.pEff / 100) : NaN;
    const cY = (toNum(v.stdY?.ws) > 0 && toNum(v.stdY?.ds) > 0 && isFinite(potY.pEff)) ? (toNum(v.stdY.ws) / toNum(v.stdY.ds)) * (potY.pEff / 100) : NaN;
    if (isFinite(cX) && cX > 0) {
      if (isFinite(toNum(v.stdX?.a1))) aX1 = ((toNum(v.stdX.a1) - blk1) / (cX * bLen)) * 10;
      if (isFinite(toNum(v.stdX?.a2))) aX2 = ((toNum(v.stdX.a2) - blk2) / (cX * bLen)) * 10;
    }
    if (isFinite(cY) && cY > 0) {
      if (isFinite(toNum(v.stdY?.a1))) aY1 = ((toNum(v.stdY.a1) - blk1) / (cY * bLen)) * 10;
      if (isFinite(toNum(v.stdY?.a2))) aY2 = ((toNum(v.stdY.a2) - blk2) / (cY * bLen)) * 10;
    }
  }
  const det = aX1 * aY2 - aY1 * aX2;
  const vm = { subMode: v.subMode || 'simultaneous', lambda1: v.lambda1 || '243', lambda2: v.lambda2 || '222', bLen, aX1, aX2, aY1, aY2, qX: aX1 > 0 ? aX2 / aX1 : NaN, qY: aY1 > 0 ? aY2 / aY1 : NaN, det };
  const validMatrix = isFinite(aX1) && isFinite(aX2) && isFinite(aY1) && isFinite(aY2) && Math.abs(det) > 1e-12;

  const solveIdx = (idx) => {
    const sub = idx === 0 ? (v.stdX || {}) : (v.stdY || {});
    const pot = idx === 0 ? potX : potY;
    const L = toNum(sub.labelClaim || p.labelClaim);
    const duParsed = parseDilutionExpr(sub.duOverride || p.defaultDu);
    const du = duParsed.valid ? duParsed.value : NaN;
    const avgWt = toNum(sub.avgWt || cubu.buAvgWt);
    const groupResults = (model.groups || []).map(g => {
      const unitCells = [];
      (g.points || []).forEach(pt => {
        pt.reps.forEach((r, ri) => {
          const A1 = toNum(r.area) - blk1, A2 = toNum(r.area2) - blk2;
          let pctKadar = NaN, wu = NaN, calcConc = NaN;
          if (validMatrix && isFinite(A1) && isFinite(A2) && isFinite(du) && du > 0 && isFinite(L) && L > 0) {
            const c1Pct = idx === 0 ? (A1 * aY2 - A2 * aY1) / (det * bLen) : (aX1 * A2 - aX2 * A1) / (det * bLen);
            const cuMgMl = c1Pct * 10;
            calcConc = cuMgMl;
            if (cubu.mode === 'BU') {
              const vw = getBuVialObj(r.rowKey);
              wu = cubu.buWeighMode === 'vial_tare' ? (toNum(vw.gross) - toNum(vw.tare)) : toNum(vw.wu || S.repWeights[r.rowKey]);
              if (isFinite(wu) && wu > 0 && isFinite(avgWt) && avgWt > 0) {
                pctKadar = (cuMgMl * du / wu) * (avgWt / L) * pot.mrFactor * 100;
              }
            } else {
              pctKadar = (cuMgMl * du / L) * pot.mrFactor * 100;
            }
          }
          unitCells.push({ rep: r, unitNo: r.repNo || (ri + 1), posKey: r.posKey || r.repLabel, area: A1, area2: A2, calcConc, wu, pctKadar });
        });
      });
      const vals = fin(unitCells.map(c => c.pctKadar));
      const avRes = cubu.mode === 'CU' ? computeUsp905Av(vals, { T: toNum(cubu.cuTargetT) || 100, L1: toNum(cubu.cuL1) || 15, L2: toNum(cubu.cuL2) || 25 }) : null;
      const buRes = cubu.mode === 'BU' ? evaluateBuAcceptance(vals, cubu.buCrit) : null;
      return { group: g, stdSt: null, groupMeta: getEffectiveGroupMeta(g), unitCells, avRes, buRes };
    });
    const firstG = groupResults[0];
    const criteriaRows = [];
    groupResults.forEach(gr => {
      const gLabel = groupResults.length > 1 ? ` (${gr.group.name})` : '';
      if (cubu.mode === 'BU' && gr.buRes) {
        gr.buRes.checks.forEach((ck, ci) => {
          criteriaRows.push({
            component: ci === 0 ? `BU${gLabel}` : '',
            componentGroup: `BU${gLabel}`,
            parameter: ck.parameter,
            resultText: ck.resultText,
            criteriaText: ck.criteriaText,
            pass: ck.pass,
            kind: ck.kind
          });
        });
      } else if (gr.avRes) {
        criteriaRows.push({
          component: `CU${gLabel}`,
          componentGroup: `CU${gLabel}`,
          parameter: `Acceptance Value (${gr.avRes.stage})`,
          resultText: isFinite(gr.avRes.avRounded) ? `AV = ${fmt(gr.avRes.avRounded, 1)} (X̄=${fmt(gr.avRes.mean, 2)}%, s=${fmt(gr.avRes.sd, 2)}%)` : '–',
          criteriaText: `AV ≤ ${fmt(gr.avRes.L1, 1)} (M=${fmt(gr.avRes.M, 2)})`,
          pass: gr.avRes.pass,
          kind: 'cu_av'
        });
      }
    });
    const anyFailV = criteriaRows.some(c => c.pass === false);
    return {
      analyteName: sub.name || `Komponen ${idx + 1}`, profile: { ...sub, labelClaim: L }, quantMode: 'vierordt',
      cubuMode: cubu.mode, cuMethod: cubu.cuMethod, pot, stdStatsMap: {},
      groupResults: groupResults.map(gr => ({ ...gr, du, avgWt, L })),
      avRes: firstG?.avRes || null, buRes: firstG?.buRes || null, criteriaRows,
      overallMean: firstG?.avRes?.mean ?? firstG?.buRes?.avg ?? NaN,
      overallSd: firstG?.avRes?.sd ?? firstG?.buRes?.sd ?? NaN,
      overallRsd: firstG?.avRes?.rsd ?? firstG?.buRes?.rsd ?? NaN,
      allPass: !anyFailV
    };
  };
  const analyteResults = [solveIdx(0), solveIdx(1)];
  return { ...analyteResults[0], analyteResults, isVierordt: true, isFdc: true, vierordtMatrix: vm, uksStatsMap, allPass: analyteResults.every(a => a.allPass) };
}

function computeSingleAnalyteResult({ model, p, profile, part, uksStatsMap, quantMode, useIs, isCompoundName, sumActive }) {
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') return solveWvStandalone(p, cubu);

  const srcObj = profile || p;
  const pot = computeEffectivePotency(srcObj);
  const stdStatsMap = {};
  (part.stdSets || []).forEach(s => {
    stdStatsMap[s.id] = computeStdStats(s, {
      useIs,
      fallbackWs: profile ? profile.stdWs : '',
      fallbackDs: (profile && profile.ds) ? profile.ds : p.defaultDs
    });
  });

  let calibRes = null;
  if (quantMode === 'calib_linear' && part.stdSets[0]) {
    calibRes = computeLinearRegression((profile && profile.calib) || p.calib || createDefaultCalibConfig(), part.stdSets[0], pot, { useIs });
  }

  const duDefaultParsed = parseDilutionExpr((profile && profile.du) || p.defaultDu);
  const L_global = toNum((profile && profile.labelClaim) || p.labelClaim);
  const avgWtGlobal = toNum((profile && profile.avgWt) || cubu.buAvgWt);
  const T = toNum((profile && profile.cuTargetT) || cubu.cuTargetT) || 100.0;
  const L1 = toNum((profile && profile.cuL1) || cubu.cuL1) || 15.0;
  const L2 = toNum((profile && profile.cuL2) || cubu.cuL2) || 25.0;

  const groupResults = [];
  (part.groups || []).forEach(g => {
    const stdSet = (part.stdSets || []).find(s => s.id === g.stdId) || part.stdSets[0];
    const stdSt = stdSet ? stdStatsMap[stdSet.id] : null;
    const gMeta = getEffectiveGroupMeta(g);
    const unitCells = [];
    let grDu = duDefaultParsed.valid ? duDefaultParsed.value : NaN;
    let grAvgWt = avgWtGlobal;
    let grL = isFinite(toNum(gMeta.labelClaimOverride)) ? toNum(gMeta.labelClaimOverride) : L_global;

    (g.points || []).forEach(pt => {
      const pp = getPointParamObj(pt.id);
      const duOv = parseDilutionExpr(pp.du);
      const du = duOv.valid ? duOv.value : (duDefaultParsed.valid ? duDefaultParsed.value : NaN);
      const L = isFinite(toNum(gMeta.labelClaimOverride)) ? toNum(gMeta.labelClaimOverride) : L_global;
      const avgWt = isFinite(toNum(pp.avgWt)) ? toNum(pp.avgWt) : avgWtGlobal;
      if (isFinite(du)) grDu = du;
      if (isFinite(avgWt)) grAvgWt = avgWt;
      if (isFinite(L)) grL = L;

      pt.reps.forEach((r, ri) => {
        const respVal = useIs ? toNum(r.respVal) : toNum(r.area);
        let pctKadar = NaN;
        let calcConc = NaN;
        let wu = NaN, gross = NaN, tare = NaN;

        if (cubu.mode === 'BU') {
          const vw = getBuVialObj(r.rowKey);
          gross = toNum(vw.gross);
          tare = toNum(vw.tare);
          if (cubu.buWeighMode === 'vial_tare') {
            wu = (isFinite(gross) && isFinite(tare) && gross > tare) ? (gross - tare) : toNum(S.repWeights[r.rowKey]);
          } else {
            wu = isFinite(toNum(vw.wu)) ? toNum(vw.wu) : toNum(S.repWeights[r.rowKey]);
          }
          if (quantMode === 'calib_linear') {
            if (calibRes && calibRes.valid && isFinite(respVal) && isFinite(du) && du > 0 && isFinite(wu) && wu > 0 && isFinite(avgWt) && avgWt > 0 && isFinite(L) && L > 0) {
              const cuRaw = (respVal - calibRes.b) / calibRes.a;
              calcConc = cuRaw;
              const cuMgMl = calibRes.unit === 'ug/mL' ? (cuRaw / 1000) : cuRaw;
              pctKadar = (cuMgMl * du / wu) * (avgWt / L) * pot.mrFactor * 100;
            }
          } else if (stdSt && isFinite(stdSt.meanArea) && stdSt.meanArea > 0 && isFinite(stdSt.ws) && stdSt.ws > 0 && isFinite(stdSt.ds) && stdSt.ds > 0 && isFinite(respVal) && isFinite(wu) && wu > 0 && isFinite(du) && du > 0 && isFinite(avgWt) && avgWt > 0 && isFinite(L) && L > 0 && isFinite(pot.pEff) && pot.pEff > 0) {
            pctKadar = (respVal / stdSt.meanArea) * (stdSt.ws / wu) * (du / stdSt.ds) * (avgWt / L) * pot.pEff * pot.mrFactor;
          }
        } else {
          // CU Unit-based formula: (Au/As)*(Ws/Ds)*(Du/L)*P_eff*(BM1/BM2)
          if (quantMode === 'calib_linear') {
            if (calibRes && calibRes.valid && isFinite(respVal) && isFinite(du) && du > 0 && isFinite(L) && L > 0) {
              const cuRaw = (respVal - calibRes.b) / calibRes.a;
              calcConc = cuRaw;
              const cuMgMl = calibRes.unit === 'ug/mL' ? (cuRaw / 1000) : cuRaw;
              pctKadar = (cuMgMl * du / L) * pot.mrFactor * 100;
            }
          } else if (stdSt && isFinite(stdSt.meanArea) && stdSt.meanArea > 0 && isFinite(stdSt.ws) && stdSt.ws > 0 && isFinite(stdSt.ds) && stdSt.ds > 0 && isFinite(respVal) && isFinite(du) && du > 0 && isFinite(L) && L > 0 && isFinite(pot.pEff) && pot.pEff > 0) {
            pctKadar = (respVal / stdSt.meanArea) * (stdSt.ws / stdSt.ds) * (du / L) * pot.pEff * pot.mrFactor;
          }
        }

        unitCells.push({
          rep: r,
          unitNo: r.repNo || (ri + 1),
          posKey: r.posKey || r.repLabel || `Pos ${ri + 1}`,
          posMeta: r.posMeta || null,
          respVal, area: toNum(r.area), isArea: toNum(r.isArea), calcConc,
          gross, tare, wu, avgWt, du, L, pctKadar, peakBreakdown: r.peakBreakdown
        });
      });
    });

    const vals = fin(unitCells.map(c => c.pctKadar));
    const avRes = cubu.mode === 'CU' ? computeUsp905Av(vals, { T, L1, L2 }) : null;
    const buRes = cubu.mode === 'BU' ? evaluateBuAcceptance(vals, cubu.buCrit) : null;
    groupResults.push({ group: g, stdSt, groupMeta: gMeta, unitCells, avRes, buRes, du: grDu, avgWt: grAvgWt, L: grL });
  });

  const baseEval = evaluateAcceptanceCriteria({
    p, profile, model, stdSets: part.stdSets, uksSets: part.uksSets,
    stdStatsMap, uksStatsMap, groupResults: [], calibRes, quantMode
  });
  const criteriaRows = [...(baseEval.criteriaRows || [])];

  groupResults.forEach(gr => {
    const gLabel = groupResults.length > 1 ? ` (${gr.group.name})` : '';
    if (cubu.mode === 'BU' && gr.buRes) {
      gr.buRes.checks.forEach((ck, ci) => {
        criteriaRows.push({
          component: ci === 0 ? `BU${gLabel}` : '',
          componentGroup: `BU${gLabel}`,
          parameter: ck.parameter,
          resultText: ck.resultText,
          criteriaText: ck.criteriaText,
          pass: ck.pass,
          kind: ck.kind
        });
      });
    } else if (gr.avRes) {
      criteriaRows.push({
        component: `CU${gLabel}`,
        componentGroup: `CU${gLabel}`,
        parameter: `Acceptance Value (${gr.avRes.stage})`,
        resultText: isFinite(gr.avRes.avRounded) ? `AV = ${fmt(gr.avRes.avRounded, 1)} (X̄=${fmt(gr.avRes.mean, 2)}%, s=${fmt(gr.avRes.sd, 2)}%)` : '–',
        criteriaText: `AV ≤ ${fmt(gr.avRes.L1, 1)} (M=${fmt(gr.avRes.M, 2)})`,
        pass: gr.avRes.pass,
        kind: 'cu_av'
      });
    }
  });

  const primary = groupResults[0];
  const primaryVals = primary ? fin(primary.unitCells.map(c => c.pctKadar)) : [];
  const overallMean = primary ? (primary.avRes?.mean ?? primary.buRes?.avg ?? mean(primaryVals)) : NaN;
  const overallSd = primary ? (primary.avRes?.sd ?? primary.buRes?.sd ?? sdev(primaryVals)) : NaN;
  const overallRsd = primary ? (primary.avRes?.rsd ?? primary.buRes?.rsd ?? rsdPct(primaryVals)) : NaN;
  const anyFail = criteriaRows.some(c => c.pass === false);

  return {
    analyteName: profile ? profile.name : (p.stdName || cubu.mode),
    profile: profile || p,
    cubuMode: cubu.mode,
    cuMethod: cubu.cuMethod,
    quantMode, useIs, sumActive, isCompoundName,
    pot, stdStatsMap, calibResult: calibRes,
    groupResults,
    avRes: primary ? primary.avRes : null,
    buRes: primary ? primary.buRes : null,
    criteriaRows,
    overallMean, overallSd, overallRsd,
    allPass: !anyFail
  };
}

function computeAssayResults() {
  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const uksStatsMap = {};
  (model.uksSets || []).forEach(u => { uksStatsMap[u.id] = computeUksStats(u); });

  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') {
    const wvRes = solveWvStandalone(p, cubu);
    return { ...wvRes, analyteResults: [wvRes], isFdc: false, uksStatsMap };
  }
  if (p.quantMode === 'vierordt') return computeVierordtResults(model, p, uksStatsMap);
  if (model.isFdc && Array.isArray(model.analyteModels) && model.analyteModels.length >= 2) {
    const analyteResults = model.analyteModels.map(am => computeSingleAnalyteResult({
      model, p, profile: am.profile, part: am, uksStatsMap,
      quantMode: p.quantMode === 'calib_linear' ? 'calib_linear' : 'external_std',
      useIs: model.isActive, isCompoundName: model.isCompoundName, sumActive: model.sumActive
    }));
    const primary = analyteResults[S._activeP4AnalyteIdx || 0] || analyteResults[0];
    return { ...primary, analyteResults, isFdc: true, uksStatsMap, allPass: analyteResults.every(a => a.allPass) };
  }
  const single = computeSingleAnalyteResult({
    model, p, profile: null, part: model, uksStatsMap,
    quantMode: p.quantMode === 'calib_linear' ? 'calib_linear' : 'external_std',
    useIs: model.isActive, isCompoundName: model.isCompoundName, sumActive: model.sumActive
  });
  return { ...single, analyteResults: [single], isFdc: false, uksStatsMap };
}

// ==================== STEP 1 & STEP 2 UI ====================
function renderScenarioBarStep1() {
  const barBox = $('#scenarioBarStep1');
  const slotBox = $('#vierordtUploadSlotBar');
  if (!barBox) return;
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const activeScId = p.quantMode === 'vierordt' ? 'vierordt' : (p.quantMode === 'calib_linear' ? 'calib' : (p.peakMode !== 'auto' ? p.peakMode : (p.scenarioHint || 'auto')));
  const scList = [
    { id: 'auto', label: 'Deteksi Otomatis' }, { id: 'single', label: 'Standar Eksternal' },
    { id: 'fdc', label: 'FDC / Multi-API' }, { id: 'sum_peaks', label: 'Total Peak (Isomer)' },
    { id: 'calib', label: 'Kurva Kalibrasi Linear' }, { id: 'is', label: 'Internal Standard (IS)' },
    { id: 'vierordt', label: 'UV-Vis 2λ (Vierordt)' }
  ];

  barBox.innerHTML = '';
  barBox.append(
    h('div', { class: 'scenario-bar' },
      h('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:8px' },
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
          h('strong', { style: 'font-size:12px' }, 'Mode Modul Uniformity:'),
          h('div', { class: 'cubu-seg' },
            h('button', { type: 'button', class: cubu.mode === 'CU' ? 'on' : '', onclick: () => { cubu.mode = 'CU'; rebuild(); } }, 'Content Uniformity (CU · USP <905>)'),
            h('button', { type: 'button', class: cubu.mode === 'BU' ? 'on' : '', onclick: () => { cubu.mode = 'BU'; cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Blend Uniformity (BU · Mixer 3×3)')
          )
        ),
        cubu.mode === 'CU' ? h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('div', { class: 'cubu-seg' },
            h('button', { type: 'button', class: cubu.cuMethod === 'cu_assay' ? 'on' : '', onclick: () => { cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'CU Instrumen (10/30 Unit)'),
            h('button', { type: 'button', class: cubu.cuMethod === 'wv' ? 'on' : '', onclick: () => { cubu.cuMethod = 'wv'; rebuild(); } }, 'Weight Variation (WV)')
          ),
          cubu.cuMethod === 'wv' ? h('button', { type: 'button', class: 'btn primary small', onclick: () => go(3) }, 'Isi Bobot WV Langsung →') : null
        ) : null
      ),
      cubu.cuMethod !== 'wv' ? h('div', { class: 'scenario-pills' },
        scList.map(sc => h('button', {
          type: 'button', class: 'scenario-pill' + (activeScId === sc.id ? ' active' : ''),
          onclick: () => {
            p.scenarioHint = sc.id;
            if (sc.id === 'vierordt') { p.quantMode = 'vierordt'; p.peakMode = 'auto'; }
            else if (sc.id === 'calib') { p.quantMode = 'calib_linear'; p.peakMode = 'auto'; }
            else if (['fdc', 'sum_peaks', 'is', 'single'].includes(sc.id)) { p.quantMode = 'external_std'; p.peakMode = sc.id; }
            else { p.quantMode = 'external_std'; p.peakMode = 'auto'; }
            rebuild();
          }
        }, sc.label))
      ) : h('div', { class: 'small muted' }, 'Mode Weight Variation (WV) menghitung AV USP <905> langsung dari bobot satuan & % Assay tanpa kromatogram.')
    )
  );
  if (slotBox) {
    slotBox.innerHTML = '';
    if (p.quantMode === 'vierordt' && cubu.cuMethod !== 'wv') {
      const v = p.vierordt || (p.vierordt = createDefaultVierordtConfig());
      const fi1 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, style: 'display:none', onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l1'; }); if (fs.length) await addUploadedFiles(fs); } });
      const fi2 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, style: 'display:none', onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l2'; }); if (fs.length) await addUploadedFiles(fs); } });
      slotBox.append(h('div', { class: 'scenario-bar', style: 'background:var(--accent-soft)' }, h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
        h('b', { style: 'font-size:12px' }, 'UV-Vis 2λ:'), fi1, fi2,
        h('button', { type: 'button', class: 'btn small', onclick: () => fi1.click() }, `Unggah λ1 (${v.lambda1 || '243'})`),
        h('button', { type: 'button', class: 'btn small', onclick: () => fi2.click() }, `Unggah λ2 (${v.lambda2 || '222'})`)
      )));
    }
  }
}

function openEmptyStructureModal() {
  const cubu = ensureCubuCfg(S.params || createBlankParams());
  const isBu = cubu.mode === 'BU';
  const gInp = h('input', { type: 'text', value: isBu ? 'Mixing Awal' : 'Sampel Core' });
  const nUInp = h('input', { type: 'number', value: isBu ? '10' : '10', min: '1', max: '30' });
  const overlay = h('div', { role: 'dialog', 'aria-modal': 'true', style: 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:16px', onclick: () => overlay.remove() });
  overlay.append(h('div', { class: 'card', style: 'max-width:420px;width:100%;padding:18px;margin:0', onclick: e => e.stopPropagation() },
    h('h3', { style: 'margin-top:0' }, isBu ? 'Buat Kerangka Posisi Mixer BU' : 'Buat Kerangka Unit CU'),
    h('div', { class: 'grid', style: 'grid-template-columns:1fr;gap:10px' },
      h('label', { class: 'f' }, isBu ? 'Tahap Mixing' : 'Kelompok Sampel (Core / Coat)', gInp),
      h('label', { class: 'f' }, isBu ? 'Jumlah Titik Posisi (10 = Lengkap)' : 'Jumlah Unit (10 / 30)', nUInp)
    ),
    h('div', { class: 'row', style: 'justify-content:flex-end;gap:8px;margin-top:14px' },
      h('button', { type: 'button', class: 'btn', onclick: () => overlay.remove() }, 'Batal'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => {
        const gName = (gInp.value || (isBu ? 'Mixing Awal' : 'Content Uniformity')).trim();
        const nU = Math.max(1, Math.min(30, parseInt(nUInp.value, 10) || 10));
        S.customGroups = S.customGroups || [];
        S.customGroups.push({ id: `grp_m_${Date.now()}`, name: gName, points: [{ name: 'Utama', nReps: nU }] });
        overlay.remove();
        rebuild();
      } }, 'Buat Kerangka')
    )
  ));
  document.body.append(overlay);
}

function renderCheck() {
  const box = $('#p2body');
  if (!box) return;
  box.innerHTML = '';
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') {
    box.append(h('div', { class: 'card', style: 'text-align:center;padding:24px' },
      h('span', { class: 'badge info' }, 'WEIGHT VARIATION (WV) STANDALONE'),
      h('h3', null, 'Mode WV Tidak Memerlukan Kromatogram'),
      h('p', { class: 'muted small' }, 'Langsung lanjut ke Langkah 3 untuk mengisi bobot satuan (10 atau 30 tablet/kapsul) dan % Assay (A).'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => go(3) }, 'Lanjut ke Input Bobot WV →')
    ));
    return;
  }

  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const isCalib = p.quantMode === 'calib_linear';
  const isVierordt = p.quantMode === 'vierordt';
  const isIs = Boolean(model.isActive);
  const vCfg = p.vierordt || createDefaultVierordtConfig();
  const hasFdcTabs = Boolean(model.isFdc && Array.isArray(model.analyteModels) && model.analyteModels.length >= 2);
  const activeIdx = hasFdcTabs ? Math.min(S._activeAnalyteIdx || 0, model.analyteModels.length - 1) : 0;
  const activeAm = hasFdcTabs ? model.analyteModels[activeIdx] : null;
  const viewStdSets = activeAm ? activeAm.stdSets : model.stdSets;
  const viewGroups = activeAm ? activeAm.groups : model.groups;

  const pdfBtnsFor = (filesList) => [...new Set((filesList || []).filter(Boolean))].map(fn => {
    const fe = (S.files || []).find(x => x && x.name === fn);
    return (fe && fe.kind === 'pdf' && typeof makePdfPreviewBtn === 'function') ? makePdfPreviewBtn(fe.name, { entry: fe, isXs: true }) : null;
  }).filter(Boolean);

  if (!viewStdSets.length && !(model.uksSets && model.uksSets.length) && !viewGroups.length && !model.unassigned.length) {
    box.append(h('div', { class: 'card', style: 'text-align:center;padding:28px 20px' },
      h('h3', { style: 'margin-top:0' }, `Belum Ada Data ${cubu.mode} Terbaca`),
      h('p', { class: 'muted small' }, 'Unggah sekuens instrumen pada Langkah 1, atau buat kerangka manual.'),
      h('div', { class: 'row', style: 'justify-content:center;gap:8px' },
        h('button', { type: 'button', class: 'btn primary small', onclick: () => go(1) }, '← Unggah Data'),
        h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Kerangka Manual')
      )
    ));
    return;
  }

  box.append(h('div', { class: 'cubu-mode-banner' },
    h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
      h('span', { class: 'badge ok' }, cubu.mode === 'BU' ? 'Mode: Blend Uniformity' : 'Mode: Content Uniformity'),
      h('span', { class: 'badge info' }, `${viewStdSets.length} Standar`),
      h('span', { class: 'badge test' }, `${viewGroups.length} Kelompok`)
    ),
    h('div', { class: 'row', style: 'gap:6px' },
      h('button', { type: 'button', class: 'btn small', onclick: () => addManualUksInjection() }, '+ UKS'),
      h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Kerangka'),
      h('button', { type: 'button', class: 'btn primary small', onclick: () => go(3) }, 'Lanjut Parameter →')
    )
  ));

  if (hasFdcTabs) {
    box.append(h('div', { class: 'card', style: 'padding:10px 14px' }, h('div', { class: 'row', style: 'justify-content:space-between' },
      h('b', { style: 'font-size:12.5px' }, 'Analit FDC:'),
      h('div', { class: 'sst-tabs' }, model.analyteModels.map((am, idx) => h('button', { type: 'button', class: 'sst-tab' + (activeIdx === idx ? ' on' : ''), onclick: () => { S._activeAnalyteIdx = idx; renderCheck(); } }, am.profile.name)))
    )));
  }

  (model.uksSets || []).forEach(u => {
    const ust = computeUksStats(u);
    box.append(h('div', { class: 'card' },
      h('div', { class: 'mhead' }, h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'badge info' }, `*${u.name}`), h('span', { class: 'small muted' }, `${u.rows.length} inj · %RSD ${fmt(ust.rsdArea, 2)}%`), ...pdfBtnsFor(u.sourceFiles)), h('button', { type: 'button', class: 'btn small', onclick: () => addManualUksInjection(u) }, '+ UKS')),
      h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null, h('th', null, 'No'), h('th', { class: 'lft' }, 'Injeksi'), h('th', null, 'Area'), h('th', null, 'Tailing'), h('th', null, 'Plates'), h('th', null, 'Aksi'))),
        h('tbody', null, u.rows.map((r, i) => h('tr', null, h('td', null, i + 1), h('td', null, r.name), h('td', { class: 'num' }, isFinite(r.area) ? fmt(r.area, 4) : '–'), h('td', null, isFinite(r.tail) ? fmt(r.tail, 2) : '–'), h('td', null, isFinite(r.plates) ? fmt(r.plates, 0) : '–'), h('td', null, h('button', { type: 'button', class: 'btn small', onclick: () => removeRowByKey(r.rowKey) }, '✕')))))
      ))
    ));
  });

  (viewStdSets || []).forEach(s => {
    const st = computeStdStats(s, { useIs: isIs });
    box.append(h('div', { class: 'card' },
      h('div', { class: 'mhead' },
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, h('span', { class: 'badge info' }, '*STANDAR'), h('h2', { style: 'margin:0' }, s.name), h('span', { class: 'small muted' }, `${s.stdRows.length} inj · Avg ${fmt(st.meanArea, 4)} · %RSD ${fmt(st.rsdArea, 2)}%`), ...pdfBtnsFor(s.sourceFiles)),
        h('div', { class: 'row', style: 'gap:5px' },
          !isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsMid') }, '+ BS Mid') : null,
          !isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsEnd') }, '+ BS End') : null,
          h('button', { type: 'button', class: 'btn small', onclick: () => addManualStdInjection(s) }, '+ Injeksi Std')
        )
      ),
      h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null, h('th', null, 'No'), h('th', { class: 'lft' }, 'Nama'), isCalib ? h('th', null, 'Level') : null, h('th', null, isVierordt ? `Abs λ1 (${vCfg.lambda1})` : 'Area'), isVierordt ? h('th', null, `Abs λ2 (${vCfg.lambda2})`) : null, isIs ? h('th', null, 'Rasio') : null, h('th', null, 'Aksi'))),
        h('tbody', null, s.stdRows.map((r, i) => h('tr', null,
          h('td', null, i + 1), h('td', null, r.name),
          isCalib ? h('td', null, extractCalibLevelKey(r.name).label) : null,
          h('td', { class: 'num' }, h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:105px', value: isFinite(toNum(r.area)) ? String(r.area) : '', oninput: e => { updateRowEdit(r.rowKey, 'area', toNum(e.target.value)); } })),
          isVierordt ? h('td', { class: 'num' }, h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:105px', value: isFinite(toNum(r.area2)) ? String(r.area2) : '', oninput: e => { updateRowEdit(r.rowKey, 'area2', toNum(e.target.value)); } })) : null,
          isIs ? h('td', { class: 'num' }, isFinite(r.respVal) ? fmt(r.respVal, 4) : '–') : null,
          h('td', null, h('button', { type: 'button', class: 'btn small', onclick: () => removeRowByKey(r.rowKey) }, '✕'))
        )))
      ))
    ));
  });

  (viewGroups || []).forEach(g => {
    const reps = (g.points || []).flatMap(pt => pt.reps);
    box.append(h('div', { class: 'card review-card is-sample' },
      h('div', { class: 'mhead' }, h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, h('span', { class: 'badge test' }, `*${g.name.toUpperCase()}`), h('span', { class: 'small muted' }, `${reps.length} ${cubu.mode === 'BU' ? 'titik posisi' : 'unit'}`), ...pdfBtnsFor(g.sourceFiles))),
      h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null, h('th', null, cubu.mode === 'BU' ? 'Posisi' : 'Unit'), h('th', { class: 'lft' }, 'Nama Injeksi'), h('th', null, isVierordt ? 'Abs λ1' : 'Area Sampel'), isVierordt ? h('th', null, 'Abs λ2') : null, isIs ? h('th', null, 'Area IS') : null, h('th', null, 'Aksi'))),
        h('tbody', null, reps.map((r, ri) => h('tr', null,
          h('td', null, h('b', null, cubu.mode === 'BU' ? (r.posKey || `Pos ${ri + 1}`) : `U${r.repNo || ri + 1}`)),
          h('td', null, r.name),
          h('td', { class: 'num' }, h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px', value: isFinite(toNum(r.area)) ? String(r.area) : '', oninput: e => { updateRowEdit(r.rowKey, 'area', toNum(e.target.value)); } })),
          isVierordt ? h('td', { class: 'num' }, h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px', value: isFinite(toNum(r.area2)) ? String(r.area2) : '', oninput: e => { updateRowEdit(r.rowKey, 'area2', toNum(e.target.value)); } })) : null,
          isIs ? h('td', { class: 'num' }, isFinite(r.isArea) ? fmt(r.isArea, 4) : '–') : null,
          h('td', null, h('button', { type: 'button', class: 'btn small', onclick: () => removeRowByKey(r.rowKey) }, '✕'))
        )))
      ))
    ));
  });
}

// ==================== STEP 3: METHOD DB ('Master Metode BU'/'Master Metode CU' + 'Tarik dari Assay') ====================
function getActiveCubuDbTab() {
  return ensureCubuCfg(S.params || createBlankParams()).mode === 'BU' ? CUBU_BU_DB_TAB : CUBU_CU_DB_TAB;
}

function parseMethodDbValues(values) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const hdr0 = String(values[0]?.[2] || '').toLowerCase();
  const isBuRow = /vial_tare|direct_wu|penimbangan/.test(hdr0);
  const items = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] || [];
    const prod = String(r[0] || '').trim(), api = String(r[1] || '').trim();
    if (!prod && !api) continue;
    if (isBuRow || values[0].length === BU_METHOD_HEADERS.length) {
      let sstRules = null, extra = {};
      try { if (r[20]) sstRules = JSON.parse(r[20]); } catch {}
      try { if (r[21]) extra = JSON.parse(r[21]); } catch {}
      items.push({
        sourceTab: CUBU_BU_DB_TAB, cubuMode: 'BU', rowIndex: i + 1,
        productName: prod, stdName: api,
        buWeighMode: String(r[2] || 'vial_tare').trim(),
        labelClaim: unquoteSheetExpr(r[3] || ''),
        buAvgWt: unquoteSheetExpr(r[4] || ''),
        sdMax: String(r[5] || '3.0').trim(), rsdMax: String(r[6] || '5.0').trim(),
        meanMin: String(r[7] || '90.0').trim(), meanMax: String(r[8] || '110.0').trim(),
        useIndiv: /^ya$/i.test(String(r[9] || '')), indivMin: String(r[10] || '85.0').trim(), indivMax: String(r[11] || '115.0').trim(),
        methodRef: String(r[13] || '').trim(), stdBasis: String(r[14] || 'as is basis').trim(),
        useMr: /^ya$/i.test(String(r[15] || '')), mrActive: String(r[16] || '').trim(), mrWs: String(r[17] || '').trim(),
        defaultDs: unquoteSheetExpr(r[18] || ''), defaultDu: unquoteSheetExpr(r[19] || ''),
        sstRules, extra
      });
    } else {
      let sstRules = null, extra = {};
      try { if (r[19]) sstRules = JSON.parse(r[19]); } catch {}
      try { if (r[20]) extra = JSON.parse(r[20]); } catch {}
      items.push({
        sourceTab: CUBU_CU_DB_TAB, cubuMode: 'CU', rowIndex: i + 1,
        productName: prod, stdName: api,
        cuMethod: String(r[2] || 'cu_assay').trim(),
        labelClaim: unquoteSheetExpr(r[3] || ''),
        cuTargetT: String(r[4] || '100.0').trim(), cuL1: String(r[5] || '15.0').trim(), cuL2: String(r[6] || '25.0').trim(),
        cuLowerSpec: String(r[7] || '90.0').trim(), cuUpperSpec: String(r[8] || '110.0').trim(),
        wvAssayPct: String(r[9] || '100.0').trim(), wvUseTare: /^ya$/i.test(String(r[10] || '')),
        methodRef: String(r[12] || '').trim(), stdBasis: String(r[13] || 'as is basis').trim(),
        useMr: /^ya$/i.test(String(r[14] || '')), mrActive: String(r[15] || '').trim(), mrWs: String(r[16] || '').trim(),
        defaultDs: unquoteSheetExpr(r[17] || ''), defaultDu: unquoteSheetExpr(r[18] || ''),
        sstRules, extra
      });
    }
  }
  return items;
}

function parseCrossAssayDbForCubu(values) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] || [];
    const prod = String(r[0] || '').trim(), api = String(r[1] || '').trim();
    if (!prod && !api) continue;
    let sstRules = null;
    try { if (r[29]) sstRules = JSON.parse(r[29]); } catch {}
    out.push({
      sourceTab: CUBU_ASSAY_DB_TAB, productName: prod, stdName: api,
      methodRef: String(r[3] || '').trim(), stdBasis: String(r[6] || 'as is basis').trim(),
      useMr: /^ya$/i.test(String(r[7] || '')), mrActive: String(r[8] || '').trim(), mrWs: String(r[9] || '').trim(),
      labelClaim: unquoteSheetExpr(r[11] || ''), defaultDs: unquoteSheetExpr(r[12] || ''), defaultDu: unquoteSheetExpr(r[13] || ''),
      sstRules
    });
  }
  return out;
}

function buildMethodDbRowFromState() {
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const extra = { quantMode: p.quantMode, peakMode: p.peakMode, analytes: p.analytes || [], calib: p.calib, projectName: p.projectName || '', sampleManufacturer: p.sampleManufacturer || '' };
  if (cubu.mode === 'BU') {
    const bc = cubu.buCrit;
    return [
      p.sampleName || '', p.stdName || '', cubu.buWeighMode || 'vial_tare',
      p.labelClaim || '', cubu.buAvgWt || '', bc.sdMax || '3.0', bc.rsdMax || '5.0',
      bc.meanMin || '90.0', bc.meanMax || '110.0', bc.useIndiv ? 'YA' : 'TIDAK', bc.indivMin || '85.0', bc.indivMax || '115.0',
      'HPLC', p.methodRef || '', p.stdBasis || 'as is basis',
      p.useMr ? 'YA' : 'TIDAK', p.mrActive || '', p.mrWs || '',
      p.defaultDs || '', p.defaultDu || '', JSON.stringify(p.sstRules || []), JSON.stringify(extra),
      p.scientist || 'AD Analyst', nowStr
    ];
  }
  return [
    p.sampleName || '', p.stdName || '', cubu.cuMethod || 'cu_assay',
    p.labelClaim || '', cubu.cuTargetT || '100.0', cubu.cuL1 || '15.0', cubu.cuL2 || '25.0',
    cubu.cuLowerSpec || '90.0', cubu.cuUpperSpec || '110.0', cubu.wvAssayPct || '100.0', cubu.wvUseTare ? 'YA' : 'TIDAK',
    'HPLC', p.methodRef || '', p.stdBasis || 'as is basis',
    p.useMr ? 'YA' : 'TIDAK', p.mrActive || '', p.mrWs || '',
    p.defaultDs || '', p.defaultDu || '', JSON.stringify(p.sstRules || []), JSON.stringify(extra),
    p.scientist || 'AD Analyst', nowStr
  ];
}

async function ensureMethodDbTab(spreadsheetId) {
  const targetTab = getActiveCubuDbTab();
  const hdrs = targetTab === CUBU_BU_DB_TAB ? BU_METHOD_HEADERS : CU_METHOD_HEADERS;
  const lastCol = targetTab === CUBU_BU_DB_TAB ? 'X' : 'W';
  const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
  let target = (sp.sheets || []).find(s => s.properties.title.trim().toLowerCase() === targetTab.toLowerCase());
  if (!target) {
    await call(SHEETS, 'update_spreadsheet', { spreadsheetId, requests: [{ addSheet: { properties: { title: targetTab } } }] });
    await call(SHEETS, 'batch_update_values', { spreadsheetId, data: [{ range: `${quoteTab(targetTab)}!A1:${lastCol}1`, values: [hdrs] }] });
    return targetTab;
  }
  return target.properties.title;
}

async function createMethodDbSheet() {
  if (METHOD_DB.busy) return;
  METHOD_DB.busy = true;
  renderParams();
  try {
    const existingId = getMethodDbId();
    if (existingId) { await ensureMethodDbTab(existingId); await loadMethodDb(true); return; }
    const cp = await call(DRIVE, 'copy_file', { fileId: CONFIG.masterTemplate, title: METHOD_DB_TITLE, parentId: S.outputFolderId || CONFIG.outputFolder });
    const newId = cp.id;
    markCreated(newId);
    const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId: newId, fields: ['sheets.properties(sheetId,title)'] });
    const tabTitle = getActiveCubuDbTab();
    const hdrs = tabTitle === CUBU_BU_DB_TAB ? BU_METHOD_HEADERS : CU_METHOD_HEADERS;
    const lastCol = tabTitle === CUBU_BU_DB_TAB ? 'X' : 'W';
    const reqs = [{ addSheet: { properties: { title: tabTitle } } }];
    (sp.sheets || []).forEach(s => reqs.push({ deleteSheet: { sheetId: s.properties.sheetId } }));
    await call(SHEETS, 'update_spreadsheet', { spreadsheetId: newId, requests: reqs });
    await call(SHEETS, 'batch_update_values', { spreadsheetId: newId, data: [{ range: `${quoteTab(tabTitle)}!A1:${lastCol}1`, values: [hdrs] }] });
    setMethodDbId(newId);
    METHOD_DB.notice = `Database "${tabTitle}" berhasil dibuat.`;
    await loadMethodDb(true);
  } catch (e) {
    METHOD_DB.error = e?.message || String(e);
  } finally {
    METHOD_DB.busy = false;
    renderParams();
  }
}

async function loadMethodDb(force = false) {
  const id = getMethodDbId();
  const targetTab = getActiveCubuDbTab();
  if (!id) { METHOD_DB.status = 'idle'; METHOD_DB.items = []; renderParams(); return METHOD_DB; }
  if (!force && METHOD_DB.status === 'ready' && METHOD_DB.forId === id && METHOD_DB.tab === targetTab) return METHOD_DB;
  METHOD_DB.status = 'loading'; METHOD_DB.error = ''; METHOD_DB.forId = id;
  renderParams();
  try {
    const tabTitle = await ensureMethodDbTab(id);
    const lastCol = tabTitle === CUBU_BU_DB_TAB ? 'X' : 'W';
    const valRes = await call(SHEETS, 'get_values', { spreadsheetId: id, range: `${quoteTab(tabTitle)}!A1:${lastCol}300` });
    Object.assign(METHOD_DB, { status: 'ready', items: parseMethodDbValues(valRes?.values || []), tab: tabTitle, error: '' });
  } catch (err) {
    Object.assign(METHOD_DB, { status: 'error', error: err?.message || String(err) });
  }
  renderParams();
  return METHOD_DB;
}

async function loadCrossAssayForCubu(force = false) {
  const id = getMethodDbId();
  if (!id) { CUBU_CROSS_CACHE.status = 'error'; CUBU_CROSS_CACHE.error = 'Hubungkan ID Database Metode terlebih dahulu.'; renderParams(); return; }
  if (!force && CUBU_CROSS_CACHE.status === 'ready' && CUBU_CROSS_CACHE.items.length) return;
  CUBU_CROSS_CACHE.status = 'loading'; CUBU_CROSS_CACHE.error = '';
  renderParams();
  try {
    const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId: id, fields: ['sheets.properties(title)'] });
    const tab = (sp.sheets || []).map(s => s.properties.title).find(t => t.trim().toLowerCase() === CUBU_ASSAY_DB_TAB.toLowerCase());
    let items = [];
    if (tab) {
      const vr = await call(SHEETS, 'get_values', { spreadsheetId: id, range: `${quoteTab(tab)}!A1:AF250` });
      items = parseCrossAssayDbForCubu(vr?.values || []);
    }
    Object.assign(CUBU_CROSS_CACHE, { status: 'ready', items, error: '' });
  } catch (err) {
    Object.assign(CUBU_CROSS_CACHE, { status: 'error', error: err?.message || String(err) });
  }
  renderParams();
}

function searchMethodDb(q) {
  const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const items = METHOD_DB.items || [];
  if (!terms.length) return items.slice(0, 40);
  return items.filter(it => terms.every(t => `${it.productName} ${it.stdName} ${it.methodRef}`.toLowerCase().includes(t))).slice(0, 40);
}

function applyMethodDbItem(it) {
  if (!it) return;
  const p = S.params;
  const cubu = ensureCubuCfg(p);
  if (it.cubuMode) cubu.mode = it.cubuMode;
  if (it.productName) p.sampleName = it.productName;
  if (it.stdName) p.stdName = it.stdName;
  if (it.labelClaim) p.labelClaim = it.labelClaim;
  if (it.methodRef) p.methodRef = it.methodRef;
  if (it.stdBasis) p.stdBasis = it.stdBasis;
  p.useMr = Boolean(it.useMr);
  if (it.mrActive !== undefined) p.mrActive = it.mrActive || p.mrActive;
  if (it.mrWs !== undefined) p.mrWs = it.mrWs || p.mrWs;
  if (it.defaultDs) p.defaultDs = it.defaultDs;
  if (it.defaultDu) p.defaultDu = it.defaultDu;
  if (Array.isArray(it.sstRules) && it.sstRules.length) p.sstRules = it.sstRules.map(r => ({ ...r }));

  if (it.buWeighMode) cubu.buWeighMode = it.buWeighMode;
  if (it.buAvgWt) cubu.buAvgWt = it.buAvgWt;
  if (it.sdMax) cubu.buCrit.sdMax = it.sdMax;
  if (it.rsdMax) cubu.buCrit.rsdMax = it.rsdMax;
  if (it.meanMin) cubu.buCrit.meanMin = it.meanMin;
  if (it.meanMax) cubu.buCrit.meanMax = it.meanMax;
  if (it.useIndiv !== undefined) cubu.buCrit.useIndiv = Boolean(it.useIndiv);
  if (it.indivMin) cubu.buCrit.indivMin = it.indivMin;
  if (it.indivMax) cubu.buCrit.indivMax = it.indivMax;

  if (it.cuMethod) cubu.cuMethod = it.cuMethod;
  if (it.cuTargetT) cubu.cuTargetT = it.cuTargetT;
  if (it.cuL1) cubu.cuL1 = it.cuL1;
  if (it.cuL2) cubu.cuL2 = it.cuL2;
  if (it.cuLowerSpec) cubu.cuLowerSpec = it.cuLowerSpec;
  if (it.cuUpperSpec) cubu.cuUpperSpec = it.cuUpperSpec;
  if (it.wvAssayPct) cubu.wvAssayPct = it.wvAssayPct;
  if (it.wvUseTare !== undefined) cubu.wvUseTare = Boolean(it.wvUseTare);

  if (it.extra) {
    if (it.extra.quantMode) p.quantMode = it.extra.quantMode;
    if (it.extra.peakMode) p.peakMode = it.extra.peakMode;
    if (Array.isArray(it.extra.analytes) && it.extra.analytes.length) p.analytes = it.extra.analytes;
    if (it.extra.calib) p.calib = it.extra.calib;
  }
  METHOD_DB.notice = `Metode "${it.productName}" dari [${it.sourceTab || getActiveCubuDbTab()}] diterapkan.`;
  S._crossImportOpen = false;
  rebuild();
}

async function saveCurrentMethodToDb() {
  const id = getMethodDbId();
  if (!id) { await askNotice('Hubungkan ID Database Metode terlebih dahulu.'); return; }
  const p = S.params;
  if (!String(p.sampleName || '').trim()) { await askNotice('Isi Nama Produk terlebih dahulu.'); return; }
  METHOD_DB.busy = true;
  renderParams();
  try {
    const tabTitle = await ensureMethodDbTab(id);
    const lastCol = tabTitle === CUBU_BU_DB_TAB ? 'X' : 'W';
    const rowValues = buildMethodDbRowFromState();
    const match = (METHOD_DB.items || []).find(it => it.productName.toLowerCase() === p.sampleName.trim().toLowerCase());
    const targetRow = match ? match.rowIndex : ((METHOD_DB.items || []).length + 2);
    await call(SHEETS, 'batch_update_values', { spreadsheetId: id, data: [{ range: `${quoteTab(tabTitle)}!A${targetRow}:${lastCol}${targetRow}`, values: [rowValues] }] });
    METHOD_DB.notice = `Metode "${p.sampleName}" disimpan ke tab "${tabTitle}" (baris ${targetRow}).`;
    await loadMethodDb(true);
  } catch (err) {
    METHOD_DB.error = err?.message || String(err);
  } finally {
    METHOD_DB.busy = false;
    renderParams();
  }
}

function buildMethodDbCard() {
  const id = getMethodDbId();
  const tabName = getActiveCubuDbTab();
  const hits = searchMethodDb(S._methodDbQuery || '');
  return h('div', { class: 'card review-card is-uks' },
    h('div', { class: 'mhead' },
      h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip uks' }, 'DATABASE METODE'), h('h2', { style: 'margin:0' }, `${tabName} & Tarik dari Assay`)),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        h('div', { class: 'cubu-cross-wrap' },
          h('button', { type: 'button', class: 'btn small', onclick: () => { S._crossImportOpen = !S._crossImportOpen; if (S._crossImportOpen && id) loadCrossAssayForCubu(false); else renderParams(); } }, 'Tarik dari Assay ▾'),
          S._crossImportOpen ? h('div', { class: 'cubu-cross-menu', onclick: e => e.stopPropagation() },
            !id ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Hubungkan ID DB terlebih dahulu.')
              : (CUBU_CROSS_CACHE.status === 'loading' ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Memuat Assay DB…')
                : (!CUBU_CROSS_CACHE.items.length ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Tidak ada entri di Master Metode Assay.')
                  : CUBU_CROSS_CACHE.items.map(ci => h('button', { type: 'button', class: 'cubu-cross-item', onclick: () => applyMethodDbItem(ci) },
                    h('b', { style: 'font-size:12px' }, ci.productName),
                    h('span', { class: 'small muted' }, `${ci.stdName}${ci.labelClaim ? ' · L=' + ci.labelClaim + ' mg' : ''}`)
                  ))
                )
              )
          ) : null
        ),
        id ? h('button', { type: 'button', class: 'btn primary small', disabled: METHOD_DB.busy, onclick: () => saveCurrentMethodToDb() }, `Simpan ke DB`)
          : h('button', { type: 'button', class: 'btn primary small', disabled: METHOD_DB.busy, onclick: () => createMethodDbSheet() }, '+ Buat DB Metode')
      )
    ),
    !id ? h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:4px' },
      h('input', { id: 'inpMethodDbLink', type: 'text', placeholder: 'Tempel URL / ID Spreadsheet Database Master Metode…', style: 'flex:1;min-width:220px' }),
      h('button', { type: 'button', class: 'btn small', onclick: () => {
        const raw = ($('#inpMethodDbLink')?.value || '').trim();
        const m = raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
        if (m || raw) { try { setMethodDbId(m ? m[1] : raw); loadMethodDb(true); } catch (e) { METHOD_DB.error = e.message; renderParams(); } }
      } }, 'Hubungkan DB')
    ) : h('div', { style: 'margin-top:4px' },
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-bottom:6px' },
        h('input', { type: 'text', placeholder: `Cari metode di ${tabName}…`, value: S._methodDbQuery || '', style: 'flex:1;min-width:190px', onfocus: () => loadMethodDb(false), oninput: e => { S._methodDbQuery = e.target.value; renderParams(); } }),
        h('button', { type: 'button', class: 'btn small', onclick: () => loadMethodDb(true) }, '↻ Muat'),
        h('button', { type: 'button', class: 'link small', onclick: () => { setMethodDbId(''); renderParams(); } }, 'Putus Link')
      ),
      hits.length ? h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, hits.slice(0, 12).map(it => h('button', { type: 'button', class: 'btn small', onclick: () => applyMethodDbItem(it) }, it.productName))) : null
    ),
    METHOD_DB.notice ? h('div', { class: 'banner ok', style: 'margin-top:6px;padding:6px 10px' }, METHOD_DB.notice) : null,
    METHOD_DB.error ? h('div', { class: 'banner err', style: 'margin-top:6px;padding:6px 10px' }, METHOD_DB.error) : null
  );
}

// ==================== STEP 3: PARAMETER BU / CU / WV ====================
async function resetAllParams() {
  const ok = await askConfirm('Kosongkan seluruh isian parameter & bobot CU/BU?', { title: 'Kosongkan Semua Isian', confirmLabel: 'Kosongkan', danger: true });
  if (!ok) return;
  S.params = createBlankParams();
  S.stdParams = {};
  S.pointParams = {};
  S.repWeights = {};
  S.buVialWeights = {};
  S.repQty = { unit: {}, liquid: {}, liquid_weight: {} };
  S._bmAiStatus = null;
  S._bmAiBusy = false;
  if (S.model) {
    S.model.stdSets.forEach(s => { S.stdParams[s.id] = { ws: '', ds: '' }; });
    S.model.groups.forEach(g => g.points.forEach(pt => { S.pointParams[pt.id] = { avgWt: '', du: '', bj: '' }; }));
  }
  renderParams();
}

function openPasteWeightsModal() {
  const cubu = ensureCubuCfg(S.params);
  const isBu = cubu.mode === 'BU';
  const isWv = cubu.mode === 'CU' && cubu.cuMethod === 'wv';
  const ta = h('textarea', { rows: '9', placeholder: isWv ? (cubu.wvUseTare ? 'Tempel Gross<TAB>Tare per baris…' : 'Tempel Bobot Satuan (mg) per baris…') : (cubu.buWeighMode === 'vial_tare' ? 'Tempel W(vial+isi)<TAB>W(vial kosong) per baris…' : 'Tempel Wu (mg) per baris…') });
  const overlay = h('div', { role: 'dialog', 'aria-modal': 'true', style: 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:16px', onclick: () => overlay.remove() });
  overlay.append(h('div', { class: 'card', style: 'max-width:460px;width:100%;padding:18px;margin:0', onclick: e => e.stopPropagation() },
    h('h3', { style: 'margin-top:0' }, isWv ? 'Tempel Bobot WV dari Excel' : 'Tempel Bobot / Vial BU dari Excel'),
    ta,
    h('div', { class: 'row', style: 'justify-content:flex-end;gap:8px;margin-top:10px' },
      h('button', { type: 'button', class: 'btn', onclick: () => overlay.remove() }, 'Batal'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => {
        const lines = (ta.value || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        if (isWv) {
          lines.forEach((ln, i) => {
            if (!cubu.wvWeights[i]) return;
            const cols = ln.split(/[\t,;]+/).map(x => x.trim());
            if (cubu.wvUseTare && cols.length >= 2) { cubu.wvWeights[i].gross = cols[0]; cubu.wvWeights[i].tare = cols[1]; }
            else { cubu.wvWeights[i].net = cols[0]; }
          });
        } else if (isBu) {
          const allReps = (S.model?.groups || []).flatMap(g => g.points.flatMap(pt => pt.reps));
          lines.forEach((ln, i) => {
            if (!allReps[i]) return;
            const vw = getBuVialObj(allReps[i].rowKey);
            const cols = ln.split(/[\t,;]+/).map(x => x.trim());
            if (cubu.buWeighMode === 'vial_tare' && cols.length >= 2) { vw.gross = cols[0]; vw.tare = cols[1]; }
            else { vw.wu = cols[0]; S.repWeights[allReps[i].rowKey] = cols[0]; }
          });
        }
        overlay.remove();
        renderParams();
      } }, 'Terapkan')
    )
  ));
  document.body.append(overlay);
}

function renderParams() {
  const box = $('#p3body');
  if (!box) return;
  box.innerHTML = '';
  const p = S.params || (S.params = createBlankParams());
  const cubu = ensureCubuCfg(p);
  if (!S.model && cubu.cuMethod !== 'wv') S.model = buildAssayModel();
  const model = S.model || { uksSets: [], stdSets: [], groups: [], detectedCompounds: [], isFdc: false };

  const isBu = cubu.mode === 'BU';
  const isWv = !isBu && cubu.cuMethod === 'wv';
  const isFdc = Boolean(!isWv && model.isFdc && Array.isArray(p.analytes) && p.analytes.length >= 2);
  const activeIdx = isFdc ? Math.min(S._activeAnalyteIdx || 0, p.analytes.length - 1) : 0;
  const tgt = isFdc ? p.analytes[activeIdx] : p;

  box.append(h('div', { class: 'p3-status-strip' },
    h('div', { class: 'p3-status-items' },
      h('span', { class: 'p3-focus-chip is-ok' }, isBu ? 'Mode: Blend Uniformity (BU)' : (isWv ? 'Mode: Weight Variation (WV)' : 'Mode: Content Uniformity (CU)')),
      h('div', { class: 'cubu-seg' },
        h('button', { type: 'button', class: !isBu ? 'on' : '', onclick: () => { cubu.mode = 'CU'; rebuild(); } }, 'CU / WV'),
        h('button', { type: 'button', class: isBu ? 'on' : '', onclick: () => { cubu.mode = 'BU'; rebuild(); } }, 'Blend Uniformity')
      )
    )
  ));

  box.append(buildMethodDbCard());

  // Card 1: Metadata & Standar (or Product Info for WV)
  const card1 = h('div', { class: 'card review-card is-std p3-compact-form' },
    h('div', { class: 'mhead' },
      h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip std' }, 'LANGKAH 3.1'), h('h2', { style: 'margin:0' }, isWv ? 'Identitas Produk & % Assay' : 'Informasi Standar & Identitas Sampel')),
      isFdc ? h('div', { class: 'sst-tabs' }, p.analytes.map((a, idx) => h('button', { type: 'button', class: 'sst-tab' + (activeIdx === idx ? ' on' : ''), onclick: () => { S._activeAnalyteIdx = idx; renderParams(); } }, a.name))) : null
    )
  );
  if (!isWv) card1.append(buildStdDbPicker());
  card1.append(
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(170px,1fr))' },
      !isWv ? h('label', { class: 'f' }, 'Nama Standar (API)', h('input', { type: 'text', placeholder: 'Misal: Paracetamol WS', value: tgt.stdName || '', oninput: e => { tgt.stdName = e.target.value; if (tgt === p) p.stdName = e.target.value; } })) : null,
      !isWv ? h('label', { class: 'f' }, 'No. LSA / Lot', h('input', { type: 'text', placeholder: 'Misal: LSA-25-001', value: tgt.stdLsa || '', oninput: e => { tgt.stdLsa = e.target.value; } })) : null,
      !isWv ? h('label', { class: 'f' }, 'Potensi (%)', h('input', { type: 'text', inputmode: 'decimal', placeholder: '99.8', value: tgt.stdPotency || '', oninput: e => { tgt.stdPotency = e.target.value; } })) : null,
      !isWv ? h('label', { class: 'f' }, 'Basis Potensi', h('select', { onchange: e => { tgt.stdBasis = e.target.value; renderParams(); } },
        h('option', { value: 'as is basis', selected: (tgt.stdBasis || 'as is basis') === 'as is basis' }, 'as is basis'),
        h('option', { value: 'anhydrous basis', selected: tgt.stdBasis === 'anhydrous basis' }, 'anhydrous basis')
      )) : null,
      h('label', { class: 'f' }, 'Nama Produk / Sampel', h('input', { type: 'text', placeholder: 'Misal: Tablet X', value: p.sampleName || '', oninput: e => { p.sampleName = e.target.value; } })),
      h('label', { class: 'f' }, 'Nomor Batch', h('input', { type: 'text', placeholder: 'B26001', value: p.sampleBatch || '', oninput: e => { p.sampleBatch = e.target.value; } })),
      h('label', { class: 'f' }, 'Tanggal Analisa', h('input', { type: 'text', placeholder: '18 Desember 2026', value: p.analysisDate || '', oninput: e => { p.analysisDate = e.target.value; } })),
      h('label', { class: 'f' }, 'Scientist AD', h('input', { type: 'text', placeholder: 'Nama Scientist', value: p.scientist || '', oninput: e => { p.scientist = e.target.value; } }))
    ),
    !isWv ? h('div', { style: 'margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--surface);border:1px solid var(--line)' },
      h('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;gap:8px' },
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: Boolean(tgt.useMr), onchange: e => { tgt.useMr = e.target.checked; renderParams(); } }), h('b', { style: 'font-size:12px' }, 'Koreksi Bobot Molekul (BM1 / BM2)')),
        h('button', { type: 'button', class: 'btn small', disabled: S._bmAiBusy, onclick: () => autoFillBmFromPubChem(tgt) }, S._bmAiBusy ? 'Mencari BM1 & BM2…' : '✨ Isi Otomatis BM1 & BM2 (PubChem)')
      ),
      tgt.useMr ? h('div', { class: 'grid', style: 'grid-template-columns:1fr 1fr;margin-top:8px' },
        h('label', { class: 'f' }, 'BM1 (Bentuk Aktif)', h('input', { type: 'text', inputmode: 'decimal', value: tgt.mrActive || '', oninput: e => { tgt.mrActive = e.target.value; } })),
        h('label', { class: 'f' }, 'BM2 (Standar Garam/Hidrat)', h('input', { type: 'text', inputmode: 'decimal', value: tgt.mrWs || '', oninput: e => { tgt.mrWs = e.target.value; } }))
      ) : null
    ) : null,
    h('details', { style: 'margin-top:8px' },
      h('summary', { class: 'small muted', style: 'cursor:pointer;font-weight:600' }, 'Detail Sekunder (ED, Manufacturer, Proyek, Ref. Metode)'),
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-top:6px' },
        h('label', { class: 'f' }, 'ED Standar', h('input', { type: 'text', value: tgt.stdEd || '', oninput: e => { tgt.stdEd = e.target.value; } })),
        h('label', { class: 'f' }, 'Manufacturer Std', h('input', { type: 'text', value: tgt.stdManufacturer || '', oninput: e => { tgt.stdManufacturer = e.target.value; } })),
        h('label', { class: 'f' }, 'Mfg Date Sampel', h('input', { type: 'text', value: p.sampleMfgDate || '', oninput: e => { p.sampleMfgDate = e.target.value; } })),
        h('label', { class: 'f' }, 'ED Sampel', h('input', { type: 'text', value: p.sampleEd || '', oninput: e => { p.sampleEd = e.target.value; } })),
        h('label', { class: 'f' }, 'Referensi Metode', h('input', { type: 'text', value: p.methodRef || '', oninput: e => { p.methodRef = e.target.value; } }))
      )
    )
  );
  box.append(card1);

  // Card 2: Mode Uniformity & Kuantifikasi
  if (!isWv) {
    const card2 = h('div', { class: 'card review-card is-uks p3-compact-form' },
      h('div', { class: 'mhead' }, h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip uks' }, 'LANGKAH 3.2'), h('h2', { style: 'margin:0' }, 'Metode Pengujian & Kuantifikasi'))),
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(175px,1fr))' },
        !isBu ? h('label', { class: 'f' }, 'Metode CU', h('select', { onchange: e => { cubu.cuMethod = e.target.value; renderParams(); } },
          h('option', { value: 'cu_assay', selected: cubu.cuMethod === 'cu_assay' }, 'Content Uniformity (Kromatografi/UV)'),
          h('option', { value: 'wv', selected: cubu.cuMethod === 'wv' }, 'Weight Variation (WV)')
        )) : h('label', { class: 'f' }, 'Mode Penimbangan Sample BU', h('select', { onchange: e => { cubu.buWeighMode = e.target.value; renderParams(); } },
          h('option', { value: 'vial_tare', selected: cubu.buWeighMode === 'vial_tare' }, 'W(vial + isi) − W(vial kosong) = Wu'),
          h('option', { value: 'direct_wu', selected: cubu.buWeighMode === 'direct_wu' }, 'Input Langsung Wu (mg)')
        )),
        h('label', { class: 'f' }, 'Mode Kuantifikasi Instrumen', h('select', { onchange: e => { p.quantMode = e.target.value; rebuild(); } },
          h('option', { value: 'external_std', selected: p.quantMode === 'external_std' }, 'Standar Eksternal (Ws / Ds)'),
          h('option', { value: 'calib_linear', selected: p.quantMode === 'calib_linear' }, 'Kurva Kalibrasi Linear'),
          h('option', { value: 'vierordt', selected: p.quantMode === 'vierordt' }, 'UV-Vis 2λ (Vierordt)')
        ))
      )
    );
    box.append(card2);
  }

  // Card 3: Penimbangan, Pengenceran (Ws, Ds, Du, AvgWt, L) or WV Weight Table
  const card3 = h('div', { class: 'card review-card is-sample p3-compact-form' },
    h('div', { class: 'mhead' },
      h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip smp' }, 'LANGKAH 3.3'), h('h2', { style: 'margin:0' }, isWv ? 'Bobot Satuan & Kadar Assay (WV)' : (isBu ? 'Penimbangan Posisi Mixer (Vial/Wu), Standar Ws/Ds & Du' : 'Standar Ws/Ds, Du & Klaim Label L (Tanpa Wu)'))),
      (isWv || isBu) ? h('button', { type: 'button', class: 'btn small', onclick: () => openPasteWeightsModal() }, 'Tempel dari Excel') : null
    )
  );
  if (isWv) {
    card3.append(
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:10px' },
        h('label', { class: 'f' }, 'Tahap WV (n)', h('select', { onchange: e => { cubu.wvStage = e.target.value; ensureCubuCfg(p); renderParams(); } },
          h('option', { value: '10', selected: cubu.wvStage !== '30' }, 'Tahap 1 (10 unit)'),
          h('option', { value: '30', selected: cubu.wvStage === '30' }, 'Tahap 2 (30 unit)')
        )),
        h('label', { class: 'f' }, 'Assay (A, %)', h('input', { type: 'text', inputmode: 'decimal', value: cubu.wvAssayPct || '100.0', oninput: e => { cubu.wvAssayPct = e.target.value; } })),
        h('label', { class: 'chk', style: 'margin-top:16px' }, h('input', { type: 'checkbox', checked: Boolean(cubu.wvUseTare), onchange: e => { cubu.wvUseTare = e.target.checked; renderParams(); } }), h('span', null, 'Kapsul/Tare Cangkang (W gross − W tare)'))
      ),
      h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null, h('th', null, 'Unit'), cubu.wvUseTare ? h('th', null, 'Bobot Isi+Cangkang (mg)') : null, cubu.wvUseTare ? h('th', null, 'Cangkang Kosong (mg)') : null, h('th', null, 'Bobot Bersih w_i (mg)'))),
        h('tbody', null, cubu.wvWeights.map((rw, ri) => {
          const calcWvNet = () => { const gg = toNum(rw.gross), tt = toNum(rw.tare); return (isFinite(gg) && isFinite(tt) && gg > tt) ? fmt(gg - tt, 2) : '–'; };
          const netEl = cubu.wvUseTare ? h('b', null, calcWvNet()) : null;
          return h('tr', null,
            h('td', { class: 'ctr' }, h('b', null, `Unit ${ri + 1}`)),
            cubu.wvUseTare ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', value: rw.gross || '', oninput: e => { rw.gross = e.target.value; if (netEl) netEl.textContent = calcWvNet(); } })) : null,
            cubu.wvUseTare ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', value: rw.tare || '', oninput: e => { rw.tare = e.target.value; if (netEl) netEl.textContent = calcWvNet(); } })) : null,
            cubu.wvUseTare ? h('td', { class: 'ctr' }, netEl)
              : h('td', null, h('input', { type: 'text', inputmode: 'decimal', placeholder: 'mg', value: rw.net || '', oninput: e => { rw.net = e.target.value; } }))
          );
        }))
      ))
    );
  } else {
    card3.append(
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:10px' },
        h('label', { class: 'f' }, 'Klaim Label L (mg/unit)', h('input', { type: 'text', inputmode: 'decimal', value: (isFdc ? tgt.labelClaim : p.labelClaim) || '', oninput: e => { if (isFdc) tgt.labelClaim = e.target.value; else p.labelClaim = e.target.value; } })),
        isBu ? h('label', { class: 'f' }, 'Avg. Wt Teoritis (mg)', h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Bobot 1 unit/dosis', value: (isFdc ? tgt.avgWt : cubu.buAvgWt) || '', oninput: e => { if (isFdc) tgt.avgWt = e.target.value; else cubu.buAvgWt = e.target.value; } })) : null,
        h('label', { class: 'f' }, 'Pengenceran Sampel Du (mL)', h('input', { type: 'text', placeholder: 'Misal: 100 atau 100*5/2', value: (isFdc ? tgt.du : p.defaultDu) || '', oninput: e => { if (isFdc) tgt.du = e.target.value; else p.defaultDu = e.target.value; } }))
      ),
      p.quantMode === 'external_std' && (model.stdSets || []).length ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:10px' },
        model.stdSets.map(s => {
          const sp = getStdParamObj(s.id);
          return h('div', { style: 'padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface)' },
            h('div', { style: 'font-size:12px;font-weight:700;margin-bottom:6px' }, s.name),
            h('div', { class: 'grid', style: 'grid-template-columns:1fr 1fr;gap:6px' },
              h('label', { class: 'f' }, 'Ws Std (mg)', h('input', { type: 'text', inputmode: 'decimal', value: sp.ws || '', oninput: e => { S.stdParams[s.id] = { ...(S.stdParams[s.id] || {}), ws: e.target.value }; } })),
              h('label', { class: 'f' }, 'Ds (mL)', h('input', { type: 'text', value: sp.ds || p.defaultDs || '', oninput: e => { S.stdParams[s.id] = { ...(S.stdParams[s.id] || {}), ds: e.target.value }; if (!p.defaultDs) p.defaultDs = e.target.value; } }))
            )
          );
        })
      ) : null,
      isBu ? (model.groups || []).map(g => {
        const reps = g.points.flatMap(pt => pt.reps);
        return h('div', { style: 'margin-top:8px' },
          h('strong', { style: 'font-size:12px;display:block;margin-bottom:5px' }, `Penimbangan Posisi — ${g.name}`),
          h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', null, 'Titik Posisi'), cubu.buWeighMode === 'vial_tare' ? h('th', null, 'W vial + isi (mg)') : null, cubu.buWeighMode === 'vial_tare' ? h('th', null, 'W vial kosong (mg)') : null, h('th', null, 'Wu (mg)'))),
            h('tbody', null, reps.map(r => {
              const vw = getBuVialObj(r.rowKey);
              const calcBuWu = () => { const gv = toNum(vw.gross), tv = toNum(vw.tare); return (isFinite(gv) && isFinite(tv) && gv > tv) ? fmt(gv - tv, 2) : '–'; };
              const wuEl = cubu.buWeighMode === 'vial_tare' ? h('b', null, calcBuWu()) : null;
              return h('tr', null,
                h('td', null, h('b', null, r.posKey || r.name)),
                cubu.buWeighMode === 'vial_tare' ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', value: vw.gross || '', oninput: e => { vw.gross = e.target.value; if (wuEl) wuEl.textContent = calcBuWu(); } })) : null,
                cubu.buWeighMode === 'vial_tare' ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', value: vw.tare || '', oninput: e => { vw.tare = e.target.value; if (wuEl) wuEl.textContent = calcBuWu(); } })) : null,
                cubu.buWeighMode === 'vial_tare' ? h('td', { class: 'ctr' }, wuEl) : h('td', null, h('input', { type: 'text', inputmode: 'decimal', value: vw.wu || '', oninput: e => { vw.wu = e.target.value; } }))
              );
            }))
          ))
        );
      }) : null
    );
  }
  box.append(card3);

  // Card 4: Kriteria BU / CU USP <905> & Aturan SST (NO preset buttons!)
  const card4 = h('div', { class: 'card review-card is-crit p3-compact-form' },
    h('div', { class: 'mhead' }, h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip crt' }, 'LANGKAH 3.4'), h('h2', { style: 'margin:0' }, isBu ? 'Kriteria Penerimaan Blend Uniformity & SST' : 'Kriteria USP <905> Acceptance Value & SST'))),
    isBu ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(175px,1fr))' },
      h('div', null, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useSd !== false, onchange: e => { cubu.buCrit.useSd = e.target.checked; renderParams(); } }), h('span', null, 'Cek SD Maks (%)')), h('input', { type: 'text', value: cubu.buCrit.sdMax || '3.0', oninput: e => { cubu.buCrit.sdMax = e.target.value; } })),
      h('div', null, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useRsd !== false, onchange: e => { cubu.buCrit.useRsd = e.target.checked; renderParams(); } }), h('span', null, 'Cek %RSD Maks (%)')), h('input', { type: 'text', value: cubu.buCrit.rsdMax || '5.0', oninput: e => { cubu.buCrit.rsdMax = e.target.value; } })),
      h('div', null, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useMean !== false, onchange: e => { cubu.buCrit.useMean = e.target.checked; renderParams(); } }), h('span', null, 'Rentang Mean (%)')), h('div', { class: 'row', style: 'gap:4px' }, h('input', { type: 'text', value: cubu.buCrit.meanMin || '90.0', oninput: e => { cubu.buCrit.meanMin = e.target.value; } }), h('input', { type: 'text', value: cubu.buCrit.meanMax || '110.0', oninput: e => { cubu.buCrit.meanMax = e.target.value; } }))),
      h('div', null, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: Boolean(cubu.buCrit.useIndiv), onchange: e => { cubu.buCrit.useIndiv = e.target.checked; renderParams(); } }), h('span', null, 'Cek Individu (%)')), h('div', { class: 'row', style: 'gap:4px' }, h('input', { type: 'text', value: cubu.buCrit.indivMin || '85.0', oninput: e => { cubu.buCrit.indivMin = e.target.value; } }), h('input', { type: 'text', value: cubu.buCrit.indivMax || '115.0', oninput: e => { cubu.buCrit.indivMax = e.target.value; } })))
    ) : h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(140px,1fr))' },
      h('label', { class: 'f' }, 'Target T (%)', h('input', { type: 'text', value: cubu.cuTargetT || '100.0', oninput: e => { cubu.cuTargetT = e.target.value; } })),
      h('label', { class: 'f' }, 'Batas L1 (AV Maks)', h('input', { type: 'text', value: cubu.cuL1 || '15.0', oninput: e => { cubu.cuL1 = e.target.value; } })),
      h('label', { class: 'f' }, 'Batas L2 (%)', h('input', { type: 'text', value: cubu.cuL2 || '25.0', oninput: e => { cubu.cuL2 = e.target.value; } })),
      h('label', { class: 'f' }, 'Lower Limit (%)', h('input', { type: 'text', value: cubu.cuLowerSpec || '90.0', oninput: e => { cubu.cuLowerSpec = e.target.value; } })),
      h('label', { class: 'f' }, 'Upper Limit (%)', h('input', { type: 'text', value: cubu.cuUpperSpec || '110.0', oninput: e => { cubu.cuUpperSpec = e.target.value; } }))
    )
  );
  if (!isWv) {
    card4.append(h('div', { style: 'margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)' },
      h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' },
        h('strong', { style: 'font-size:12px' }, 'Aturan Kesesuaian Sistem (SST)'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { p.sstRules.push({ id: `sst_${Date.now()}`, source: 'std', sourceMatch: '', param: 'rsd', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' }); renderParams(); } }, '+ Aturan SST')
      ),
      (p.sstRules || []).map((rule, ri) => h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-bottom:4px' },
        h('select', { style: 'width:105px', onchange: e => { rule.source = e.target.value; renderParams(); } }, h('option', { value: 'std', selected: rule.source === 'std' }, 'Standar'), h('option', { value: 'uks', selected: rule.source === 'uks' }, 'UKS')),
        h('select', { style: 'width:140px', onchange: e => { rule.param = e.target.value; renderParams(); } }, Object.entries(SST_PARAM_META).map(([k, m]) => h('option', { value: k, selected: rule.param === k }, m.label))),
        h('select', { style: 'width:88px', onchange: e => { rule.op = e.target.value; renderParams(); } }, h('option', { value: 'max', selected: rule.op === 'max' }, 'NMT'), h('option', { value: 'min', selected: rule.op === 'min' }, 'NLT')),
        rule.op !== 'max' ? h('input', { type: 'text', style: 'width:70px', value: rule.min || '', oninput: e => { rule.min = e.target.value; } }) : null,
        rule.op !== 'min' ? h('input', { type: 'text', style: 'width:70px', value: rule.max || '', oninput: e => { rule.max = e.target.value; } }) : null,
        h('button', { type: 'button', class: 'btn small', onclick: () => { p.sstRules.splice(ri, 1); renderParams(); } }, '✕')
      ))
    ));
  }
  box.append(card4);
}

// ==================== STEP 4: CHARTS (BU 3x3 HEATMAP / CU DISTRIBUTION) & HASIL ====================
function buildAssaySvgChart(ar) {
  const gr = ar.groupResults && ar.groupResults[0];
  if (ar.cubuMode === 'BU') {
    const W = 520, H = 210, cw = 154, ch = 46, gap = 8;
    const cells = gr ? gr.unitCells : [];
    const gridSlots = [
      { label: 'Atas Kiri', x: 14, y: 12 }, { label: 'Atas Tengah', x: 14 + cw + gap, y: 12 }, { label: 'Atas Kanan', x: 14 + 2 * (cw + gap), y: 12 },
      { label: 'Tengah Kiri', x: 14, y: 66 }, { label: 'Tengah Tengah', x: 14 + cw + gap, y: 66 }, { label: 'Tengah Kanan', x: 14 + 2 * (cw + gap), y: 66 },
      { label: 'Bawah Kiri', x: 14, y: 120 }, { label: 'Bawah Tengah', x: 14 + cw + gap, y: 120 }, { label: 'Bawah Kanan', x: 14 + 2 * (cw + gap), y: 120 },
      { label: 'Dead-spot', x: 14, y: 172, w: 3 * cw + 2 * gap, h: 30 }
    ];
    let rects = '';
    gridSlots.forEach(sl => {
      const rw = sl.w || cw, rh = sl.h || ch;
      if (sl.label === 'Tengah Tengah') {
        const c1 = cells.find(c => /tengah\s*tengah\s*1/i.test(c.posKey));
        const c2 = cells.find(c => /tengah\s*tengah\s*2/i.test(c.posKey));
        const v1 = c1?.pctKadar, v2 = c2?.pctKadar;
        const fill1 = !isFinite(v1) ? '#f8fafc' : (v1 >= 90 && v1 <= 110 ? '#dcfce7' : '#fee2e2');
        const fill2 = !isFinite(v2) ? '#f8fafc' : (v2 >= 90 && v2 <= 110 ? '#dcfce7' : '#fee2e2');
        rects += `<rect x="${sl.x}" y="${sl.y}" width="${(rw - 4) / 2}" height="${rh}" rx="6" fill="${fill1}" stroke="#94a3b8"/>`;
        rects += `<text x="${sl.x + (rw - 4) / 4}" y="${sl.y + 18}" text-anchor="middle" font-size="9" font-weight="700" fill="#475569">TT1</text>`;
        rects += `<text x="${sl.x + (rw - 4) / 4}" y="${sl.y + 34}" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">${isFinite(v1) ? fmt(v1, 1) + '%' : '–'}</text>`;
        const x2 = sl.x + (rw - 4) / 2 + 4;
        rects += `<rect x="${x2}" y="${sl.y}" width="${(rw - 4) / 2}" height="${rh}" rx="6" fill="${fill2}" stroke="#94a3b8"/>`;
        rects += `<text x="${x2 + (rw - 4) / 4}" y="${sl.y + 18}" text-anchor="middle" font-size="9" font-weight="700" fill="#475569">TT2</text>`;
        rects += `<text x="${x2 + (rw - 4) / 4}" y="${sl.y + 34}" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">${isFinite(v2) ? fmt(v2, 1) + '%' : '–'}</text>`;
      } else {
        const hit = cells.find(c => String(c.posKey || '').toLowerCase() === sl.label.toLowerCase());
        const v = hit?.pctKadar;
        const fill = !isFinite(v) ? '#f8fafc' : (v >= 90 && v <= 110 ? '#dcfce7' : '#fee2e2');
        rects += `<rect x="${sl.x}" y="${sl.y}" width="${rw}" height="${rh}" rx="6" fill="${fill}" stroke="#94a3b8"/>`;
        rects += `<text x="${sl.x + rw / 2}" y="${sl.y + (sl.h ? 12 : 17)}" text-anchor="middle" font-size="9" font-weight="700" fill="#475569">${sl.label}</text>`;
        rects += `<text x="${sl.x + rw / 2}" y="${sl.y + (sl.h ? 24 : 35)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f172a">${isFinite(v) ? fmt(v, 1) + '%' : '–'}</text>`;
      }
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:215px;display:block" aria-label="Heatmap 3x3 Posisi Mixer BU">${rects}</svg>`;
  }

  // CU / WV Unit Distribution Chart
  const W = 540, H = 200, padL = 42, padR = 16, padT = 18, padB = 30;
  const pW = W - padL - padR, pH = H - padT - padB;
  const cells = gr ? gr.unitCells : [];
  const av = ar.avRes || {};
  const vals = fin(cells.map(c => c.pctKadar));
  const minY = Math.min(70, ...(vals.length ? vals : [85]), isFinite(av.minAllowed) ? av.minAllowed - 5 : 75);
  const maxY = Math.max(130, ...(vals.length ? vals : [115]), isFinite(av.maxAllowed) ? av.maxAllowed + 5 : 125);
  const yOf = v => padT + pH - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * pH;

  let svg = '';
  [85, 100, 115].forEach(yv => {
    const yy = yOf(yv);
    svg += `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="${yv === 100 ? '#94a3b8' : '#e2e8f0'}" stroke-dasharray="${yv === 100 ? '4 3' : ''}"/>`;
    svg += `<text x="${padL - 5}" y="${yy + 3}" text-anchor="end" font-size="9" fill="#64748b">${yv}%</text>`;
  });
  cells.forEach((c, i) => {
    if (!isFinite(c.pctKadar)) return;
    const x = padL + ((i + 0.5) / Math.max(1, cells.length)) * pW;
    const y = yOf(c.pctKadar);
    const isOut = av.outlierIndices && av.outlierIndices.includes(i);
    svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${isOut ? '#ef4444' : '#6d28d9'}" stroke="#fff" stroke-width="1.5"/>`;
    svg += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="8" fill="#475569">${c.unitNo}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:205px;display:block" aria-label="Grafik Distribusi Unit CU">${svg}</svg>`;
}

function drawAssayCanvasChart(ar, W = 620, H = 200) {
  if (typeof document === 'undefined') return '';
  const cvs = document.createElement('canvas');
  cvs.width = W; cvs.height = H;
  const ctx = cvs.getContext && cvs.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1e293b'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText(ar.cubuMode === 'BU' ? 'Blend Uniformity Mean & SD Profile' : 'Content Uniformity Unit Distribution', 14, 22);
  const gr = ar.groupResults && ar.groupResults[0];
  const cells = gr ? gr.unitCells : [];
  if (cells.length) {
    const padL = 44, padR = 16, padT = 34, padB = 26, pW = W - padL - padR, pH = H - padT - padB;
    const yOf = v => padT + pH - ((Math.max(70, Math.min(130, v)) - 70) / 60) * pH;
    ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(padL, yOf(100)); ctx.lineTo(W - padR, yOf(100)); ctx.stroke();
    cells.forEach((c, i) => {
      if (!isFinite(c.pctKadar)) return;
      const x = padL + ((i + 0.5) / cells.length) * pW, y = yOf(c.pctKadar);
      ctx.fillStyle = '#6d28d9'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    });
  }
  return cvs.toDataURL('image/png');
}

function renderResults() {
  const box = $('#p4body');
  if (!box) return;
  box.innerHTML = '';
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const isWv = cubu.mode === 'CU' && cubu.cuMethod === 'wv';
  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  const activeIdx = Math.min(S._activeP4AnalyteIdx || 0, analyteList.length - 1);
  const ar = analyteList[activeIdx] || res;

  box.append(h('div', { class: 'card', style: 'padding:10px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px' },
    analyteList.length > 1 ? h('div', { class: 'sst-tabs' }, analyteList.map((a, idx) => h('button', { type: 'button', class: 'sst-tab' + (activeIdx === idx ? ' on' : ''), onclick: () => { S._activeP4AnalyteIdx = idx; renderResults(); } }, a.analyteName))) : h('b', null, `${p.sampleName || cubu.mode} — ${cubu.mode === 'BU' ? 'Blend Uniformity' : (cubu.cuMethod === 'wv' ? 'Weight Variation' : 'Content Uniformity')}`),
    h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'btn small', onclick: () => { const b = new Blob([buildDelimitedExport(',')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${cubu.mode}_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.csv`; a.click(); } }, 'Ekspor CSV'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(buildDelimitedExport('\t')); } }, 'Salin TSV'),
      h('button', { type: 'button', class: 'btn small', onclick: () => printReportWindow() }, 'Cetak'),
      h('button', { type: 'button', class: 'btn primary small', onclick: () => exportPDF() }, 'Ekspor PDF'),
      h('button', { type: 'button', class: 'btn small', onclick: () => go(5) }, 'Kirim ke Sheets →')
    )
  ));

  const primaryGr = ar.groupResults?.[0];
  const av = ar.avRes;
  const bu = ar.buRes;
  const passCls = (av ? av.pass : bu?.pass) === true ? 'ok' : ((av ? av.pass : bu?.pass) === false ? 'err' : 'warn');

  box.append(h('div', { class: 'card review-card is-sample' },
    h('div', { class: 'p4-hero-grid' },
      h('div', null,
        h('span', { class: `badge ${passCls}` }, av ? av.statusText : (bu?.pass === true ? 'MEMENUHI SYARAT BU' : (bu?.pass === false ? 'TIDAK MEMENUHI BU' : 'Menunggu Data'))),
        av?.nextStep ? h('div', { class: 'small', style: 'color:var(--warn);font-weight:600;margin-top:5px' }, av.nextStep) : null,
        h('div', { class: 'p4-kpi-strip' },
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, 'Rata-rata (X̄)'), h('div', { class: 'k-val' }, isFinite(ar.overallMean) ? `${fmt(ar.overallMean, 2)}%` : '–')),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, cubu.mode === 'CU' ? 'Nilai AV USP' : 'SD (% Kadar)'), h('div', { class: `k-val ${passCls}` }, cubu.mode === 'CU' ? (isFinite(av?.avRounded) ? fmt(av.avRounded, 1) : '–') : (isFinite(ar.overallSd) ? `${fmt(ar.overallSd, 2)}%` : '–'))),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, '%RSD'), h('div', { class: 'k-val' }, isFinite(ar.overallRsd) ? `${fmt(ar.overallRsd, 2)}%` : '–'))
        ),
        cubu.mode === 'CU' && av?.valid ? h('div', { class: 'av-breakdown-box' },
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, 'M (Referensi)'), h('div', { class: 'v-num' }, fmt(av.M, 2))),
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, 'k (Konstanta)'), h('div', { class: 'v-num' }, fmt(av.k, 1))),
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, '|M − X̄| + k·s'), h('div', { class: 'v-num' }, `${fmt(av.avRaw, 2)} → ${fmt(av.avRounded, 1)}`))
        ) : null
      ),
      h('div', { html: buildAssaySvgChart(ar) })
    )
  ));

  // Per-Group Detail Table
  (ar.groupResults || []).forEach(gr => {
    box.append(h('div', { class: 'card review-card is-std' },
      h('h3', { style: 'margin-top:0' }, `${gr.group.name} (${gr.unitCells.length} data)`),
      h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null,
          h('th', null, cubu.mode === 'BU' ? 'Posisi' : 'Unit'),
          h('th', null, isWv ? 'Bobot (mg)' : 'Area / Respons'),
          cubu.mode === 'BU' ? h('th', null, 'Wu (mg)') : null,
          h('th', null, '% Kadar (x_i)'),
          cubu.mode === 'CU' && gr.avRes?.n >= 30 ? h('th', null, 'Batas L2') : null
        )),
        h('tbody', null,
          gr.unitCells.map((c, ci) => {
            const isOut = cubu.mode === 'CU' && gr.avRes?.outlierIndices?.includes(ci);
            return h('tr', null,
              h('td', null, h('b', null, cubu.mode === 'BU' ? c.posKey : `Unit ${c.unitNo}`)),
              h('td', { class: 'num' }, isFinite(c.area) ? fmt(c.area, isWv ? 2 : 4) : '–'),
              cubu.mode === 'BU' ? h('td', { class: 'ctr' }, isFinite(c.wu) ? fmt(c.wu, 2) : '–') : null,
              h('td', { class: 'ctr kadar-emph', style: isOut ? 'color:var(--err);font-weight:800' : '' }, isFinite(c.pctKadar) ? `${fmt(c.pctKadar, 1)}%` : '–'),
              cubu.mode === 'CU' && gr.avRes?.n >= 30 ? h('td', { class: 'ctr' }, isOut ? h('span', { class: 'badge err small' }, 'Outlier L2') : h('span', { class: 'badge ok small' }, 'Dalam Rentang')) : null
            );
          })
        )
      ))
    ));
  });

  // Acceptance Criteria Table
  box.append(h('div', { class: 'card review-card is-crit' },
    h('h3', { style: 'margin-top:0' }, 'Ringkasan Kriteria Penerimaan SST & Uniformity'),
    h('div', { class: 'tblwrap' }, h('table', { class: 'tbl tbl-crit' },
      h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Komponen'), h('th', { class: 'lft' }, 'Parameter'), h('th', { class: 'ctr' }, 'Hasil'), h('th', { class: 'ctr' }, 'Syarat'), h('th', { class: 'ctr' }, 'Status'))),
      h('tbody', null, (ar.criteriaRows || []).map(cr => h('tr', null,
        h('td', null, h('b', null, cr.component || '')),
        h('td', null, cr.parameter),
        h('td', { class: 'ctr crit-val' }, cr.resultText),
        h('td', { class: 'ctr' }, cr.criteriaText),
        h('td', { class: 'ctr' }, cr.pass === null ? h('span', { class: 'badge small' }, 'N/A') : h('span', { class: 'badge small ' + (cr.pass ? 'ok' : 'err') }, cr.pass ? 'Memenuhi' : 'TMS'))
      )))
    ))
  ));
}

// ==================== STEP 4 EXPORTS (CSV / TSV / PRINT / PDF) ====================
function buildDelimitedExport(sep) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const lines = [];
  const row = arr => lines.push(arr.map(v => { const s = String(v ?? ''); return (sep === ',' && (s.includes(',') || s.includes('"'))) ? `"${s.replace(/"/g, '""')}"` : s; }).join(sep));
  row([`LAPORAN ${cubu.mode === 'BU' ? 'BLEND UNIFORMITY' : 'CONTENT UNIFORMITY'} (${cubu.cuMethod})`]);
  row(['Produk', p.sampleName || '-', 'Batch', p.sampleBatch || '-', 'Scientist', p.scientist || '-']);
  row([]);
  (res.groupResults || []).forEach(gr => {
    row([gr.group.name]);
    row([cubu.mode === 'BU' ? 'Posisi' : 'Unit', cubu.cuMethod === 'wv' ? 'Bobot (mg)' : 'Area', '% Kadar']);
    gr.unitCells.forEach(c => row([cubu.mode === 'BU' ? c.posKey : `Unit ${c.unitNo}`, isFinite(c.area) ? fmtDot(c.area, 4) : '', isFinite(c.pctKadar) ? fmtDot(c.pctKadar, 1) : '']));
    row([]);
  });
  return lines.join('\n');
}

function printReportWindow() {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const w = window.open('', '_blank', 'width=960,height=740');
  if (!w) return;
  const rowsHtml = (res.groupResults || []).map(gr => `<h3>${escHtml(gr.group.name)}</h3><table><thead><tr><th>${cubu.mode === 'BU' ? 'Posisi' : 'Unit'}</th><th>Area/Bobot</th><th>% Kadar</th></tr></thead><tbody>${gr.unitCells.map(c => `<tr><td>${escHtml(cubu.mode === 'BU' ? c.posKey : `Unit ${c.unitNo}`)}</td><td>${isFinite(c.area) ? fmt(c.area, 4) : '-'}</td><td>${isFinite(c.pctKadar) ? fmt(c.pctKadar, 1) + '%' : '-'}</td></tr>`).join('')}</tbody></table>`).join('');
  w.document.write(`<!DOCTYPE html><html><head><title>Laporan ${cubu.mode}</title><style>body{font-family:sans-serif;font-size:12px;margin:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:5px;text-align:center}th{background:#f1f5f9}</style></head><body><h2>LAPORAN ${cubu.mode === 'BU' ? 'BLEND UNIFORMITY' : 'CONTENT UNIFORMITY'}</h2><p>Produk: <b>${escHtml(p.sampleName || '-')}</b> · Batch: ${escHtml(p.sampleBatch || '-')}</p>${rowsHtml}<script>window.onload=()=>window.print();<\/script></body></html>`);
  w.document.close();
}

function exportPDF() {
  const res = computeAssayResults();
  const jsPDFClass = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDFClass) { printReportWindow(); return; }
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text(`LAPORAN ${cubu.mode === 'BU' ? 'BLEND UNIFORMITY' : 'CONTENT UNIFORMITY'} - ${(p.sampleName || 'PRODUK').toUpperCase()}`, 105, 16, { align: 'center' });
  let curY = 26;
  const chartImg = drawAssayCanvasChart(res, 620, 180);
  if (chartImg && typeof doc.addImage === 'function') { doc.addImage(chartImg, 'PNG', 14, curY, 182, 50); curY += 54; }
  (res.groupResults || []).forEach(gr => {
    doc.autoTable({ startY: curY, head: [[cubu.mode === 'BU' ? 'Posisi' : 'Unit', cubu.cuMethod === 'wv' ? 'Bobot (mg)' : 'Area', '% Kadar']], body: gr.unitCells.map(c => [cubu.mode === 'BU' ? c.posKey : `U${c.unitNo}`, isFinite(c.area) ? fmt(c.area, 2) : '-', isFinite(c.pctKadar) ? fmt(c.pctKadar, 1) + '%' : '-']), theme: 'grid', styles: { fontSize: 7.5 }, margin: { left: 14, right: 14 } });
    curY = doc.lastAutoTable.finalY + 5;
  });
  doc.save(`Laporan_${cubu.mode}_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
}

// ==================== STEP 5: MASTER TEMPLATE SHEETS ('Mixing Awal', 'Mixing Akhir ', 'CU & AV', 'Cover') ====================
function makeSheetFormulaHelpers(sheetLocale) {
  const useCommaDec = isCommaDecimalLocale(sheetLocale);
  const fArgSep = useCommaDec ? ';' : ',';
  const fNum = (n) => { const s = Number.isFinite(Number(n)) ? String(Number(n)) : '0'; return useCommaDec ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s; };
  const fExpr = (expr) => { const raw = String(expr == null ? '' : expr).replace(/(^|[^\d])\.(\d)/g, '$10.$2'); return useCommaDec ? raw.replace(/(\d)\.(\d)/g, '$1,$2') : raw; };
  const fValOrExpr = v => {
    if (typeof v === 'number') return isFinite(v) ? v : '';
    const s = String(v ?? '').trim();
    if (!s) return '';
    if (/^[0-9.+*/()\s-]+$/.test(s) && /[+*/-]/.test(s)) return fExpr('=' + s);
    const n = toNum(s);
    return isFinite(n) ? n : fExpr(s);
  };
  return { useCommaDec, fArgSep, fNum, fExpr, fValOrExpr };
}

function renderSend() {
  const sendBox = $('#sendList');
  if (!sendBox) return;
  sendBox.innerHTML = '';
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const res = computeAssayResults();
  sendBox.append(h('div', { class: 'card' },
    h('strong', null, cubu.mode === 'BU' ? "Target Master Template: Tab 'Mixing Awal' / 'Mixing Akhir '" : "Target Master Template: Tab 'Content Uniformity Core/Coat' + 'AV Core/Coat'"),
    h('div', { class: 'small muted', style: 'margin-top:4px' }, `${(res.groupResults || []).length} kelompok · Rata-rata ${isFinite(res.overallMean) ? fmt(res.overallMean, 2) + '%' : '–'}`)
  ));
  const btnNew = $('#btnExportNewSheet');
  if (btnNew) btnNew.textContent = cubu.mode === 'BU' ? 'Buat Spreadsheet Baru (Tab Mixing)' : 'Buat Spreadsheet Baru (Tab CU & AV)';
}

async function populateMasterKadarTab(spreadsheetId, res, opts = {}) {
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['properties.locale', 'sheets.properties(sheetId,title)'] });
  const sheetLocale = sp?.properties?.locale || 'en_US';
  const { fArgSep, fNum, fExpr, fValOrExpr } = makeSheetFormulaHelpers(sheetLocale);
  const sheets = sp?.sheets || [];
  const updates = [];
  const keptSheetIds = new Set();
  const potEff = isFinite(res.pot?.pEff) ? res.pot.pEff * (res.pot?.mrFactor || 1) : 100;
  const firstStd = S.model?.stdSets?.[0];
  const firstStdSt = firstStd ? res.stdStatsMap[firstStd.id] : null;
  const coverSheet = sheets.find(s => s.properties.title.trim().toLowerCase() === 'cover');

  if (cubu.mode === 'BU') {
    const groups = res.groupResults || [];
    for (let gi = 0; gi < groups.length; gi++) {
      const gr = groups[gi];
      const isAkhir = /akhir|final/i.test(gr.group.name) || gi === 1;
      const targetMatch = isAkhir
        ? sheets.find(s => s.properties.title.trim().toLowerCase() === 'mixing akhir')
        : sheets.find(s => s.properties.title.trim().toLowerCase() === 'mixing awal');
      if (!targetMatch) continue;
      const tabTitle = targetMatch.properties.title; // preserves trailing space on 'Mixing Akhir '
      keptSheetIds.add(targetMatch.properties.sheetId);

      updates.push(
        { range: `${quoteTab(tabTitle)}!A3`, values: [[`BLEND UNIFORMITY ${(p.sampleName || 'PRODUK').toUpperCase()} (${gr.group.name})`]] },
        { range: `${quoteTab(tabTitle)}!B6:B7`, values: [[`: ${p.analysisDate || '-'}`], [`: ${p.scientist || '-'}`]] },
        { range: `${quoteTab(tabTitle)}!B10:B14`, values: [[p.stdName || '-'], [p.stdLsa || '-'], [res.pot?.displayStr || '-'], [p.stdEd || '-'], [p.stdManufacturer || '-']] },
        { range: `${quoteTab(tabTitle)}!F10:F14`, values: [[p.sampleName || '-'], [p.sampleBatch || '-'], [p.sampleMfgDate || '-'], [p.sampleEd || '-'], [p.sampleManufacturer || '-']] }
      );

      if (firstStd && firstStdSt) {
        const stdRows = [];
        for (let i = 0; i < Math.max(5, firstStd.stdRows.length); i++) {
          const r = firstStd.stdRows[i];
          const endS = 17 + Math.max(5, firstStd.stdRows.length);
          if (i === 0) stdRows.push([1, firstStdSt.ws || '', fValOrExpr(firstStdSt.dsRaw || firstStdSt.ds), r?.area ?? '', fExpr(`=AVERAGE(D18:D${endS})`), fExpr(`=STDEV(D18:D${endS})`), fExpr(`=F18/E18*100`), r?.tail ?? '', r?.plates ?? '']);
          else stdRows.push([i + 1, '', '', r?.area ?? '', '', '', '', r?.tail ?? '', r?.plates ?? '']);
        }
        updates.push({ range: `${quoteTab(tabTitle)}!A18:I${17 + stdRows.length}`, values: stdRows });
      }

      const startR = 27;
      const sampleRows = gr.unitCells.map((c, ci) => {
        const rn = startR + ci;
        const wuCell = cubu.buWeighMode === 'vial_tare' ? fExpr(`=D${rn}-E${rn}`) : (isFinite(c.wu) ? c.wu : '');
        const fL = fExpr(`=(B${rn}/$E$18)*($C$${startR}/F${rn})*($I$${startR}/$H$${startR})*($G$${startR}/$J$${startR})*$K$${startR}`);
        return [
          c.posKey || `Pos ${ci + 1}`,
          isFinite(c.area) ? c.area : '',
          ci === 0 ? (firstStdSt?.ws || '') : '',
          isFinite(c.gross) ? c.gross : '',
          isFinite(c.tare) ? c.tare : '',
          wuCell,
          ci === 0 ? fNum(gr.avgWt) : '',
          ci === 0 ? fValOrExpr(firstStdSt?.dsRaw || firstStdSt?.ds || p.defaultDs) : '',
          ci === 0 ? fNum(gr.du) : '',
          ci === 0 ? fNum(gr.L) : '',
          ci === 0 ? fNum(potEff) : '',
          fL
        ];
      });
      const endR = startR + Math.max(0, sampleRows.length - 1);
      updates.push({ range: `${quoteTab(tabTitle)}!A${startR}:L${endR}`, values: sampleRows });
      const avgR = endR + 1;
      updates.push({
        range: `${quoteTab(tabTitle)}!A${avgR}:L${avgR + 2}`,
        values: [
          ['Rata-rata', '', '', '', '', '', '', '', '', '', '', fExpr(`=AVERAGE(L${startR}:L${endR})`)],
          ['SD', '', '', '', '', '', '', '', '', '', '', fExpr(`=STDEV(L${startR}:L${endR})`)],
          ['%RSD', '', '', '', '', '', '', '', '', '', '', fExpr(`=L${avgR + 1}/L${avgR}*100`)]
        ]
      });
      if (!opts.isNewCopy && coverSheet && gi === 0) {
        const ct = coverSheet.properties.title;
        updates.push(
          { range: `${quoteTab(ct)}!B3:B7`, values: [[`: ${p.sampleName || '-'}`], [`: ${p.sampleBatch || '-'}`], [`: ${p.projectName || '-'}`], [`: ${p.analysisDate || '-'}`], [`: ${p.methodRef || '-'}`]] },
          { range: `${quoteTab(ct)}!C13`, values: [[`Avg ${fmt(gr.buRes?.avg, 1)}% · SD ${fmt(gr.buRes?.sd, 2)}%`]] },
          { range: `${quoteTab(ct)}!E13`, values: [[`SD ≤ ${cubu.buCrit.sdMax || '3.0'}%`]] }
        );
      }
    }
  } else {
    // CU / WV Paired Tab Export ('Content Uniformity Core'+'AV Core' or 'Content Uniformity Coat'+'AV Coat')
    const groups = res.groupResults || [];
    for (let gi = 0; gi < groups.length; gi++) {
      const gr = groups[gi];
      const isCoat = /coat|salut/i.test(gr.group.name) || gi === 1;
      const cuTab = isCoat
        ? (sheets.find(s => s.properties.title.trim().toLowerCase() === 'content uniformity coat') || sheets.find(s => s.properties.title.trim().toLowerCase() === 'content uniformity core'))
        : (sheets.find(s => s.properties.title.trim().toLowerCase() === 'content uniformity core') || sheets.find(s => s.properties.title.trim().toLowerCase() === 'content uniformity coat'));
      const avTab = isCoat
        ? (sheets.find(s => s.properties.title.trim().toLowerCase() === 'av coat') || sheets.find(s => s.properties.title.trim().toLowerCase() === 'av core'))
        : (sheets.find(s => s.properties.title.trim().toLowerCase() === 'av core') || sheets.find(s => s.properties.title.trim().toLowerCase() === 'av coat'));
      if (!cuTab) continue;
      const cuTitle = cuTab.properties.title;
      keptSheetIds.add(cuTab.properties.sheetId);
      if (avTab) keptSheetIds.add(avTab.properties.sheetId);

      updates.push(
        { range: `${quoteTab(cuTitle)}!A3`, values: [[`CONTENT UNIFORMITY ${(p.sampleName || 'PRODUK').toUpperCase()} (${gr.group.name})`]] },
        { range: `${quoteTab(cuTitle)}!B6:B7`, values: [[`: ${p.analysisDate || '-'}`], [`: ${p.scientist || '-'}`]] },
        { range: `${quoteTab(cuTitle)}!B11:B15`, values: [[p.stdName || '-'], [p.stdLsa || '-'], [res.pot?.displayStr || '-'], [p.stdEd || '-'], [p.stdManufacturer || '-']] },
        { range: `${quoteTab(cuTitle)}!E11:E15`, values: [[p.sampleName || '-'], [p.sampleBatch || '-'], [p.sampleMfgDate || '-'], [p.sampleEd || '-'], [p.sampleManufacturer || '-']] }
      );

      if (firstStd && firstStdSt && cubu.cuMethod !== 'wv') {
        const nStd = Math.max(5, firstStd.stdRows.length);
        const endS = 19 + nStd;
        const stdRows = [];
        for (let i = 0; i < nStd; i++) {
          const r = firstStd.stdRows[i];
          if (i === 0) stdRows.push([1, firstStdSt.ws || '', fValOrExpr(firstStdSt.dsRaw || firstStdSt.ds), r?.area ?? '', fExpr(`=AVERAGE(D20:D${endS})`), fExpr(`=STDEV(D20:D${endS})`), fExpr(`=F20/E20*100`), r?.tail ?? '']);
          else stdRows.push([i + 1, '', '', r?.area ?? '', '', '', '', r?.tail ?? '']);
        }
        updates.push({ range: `${quoteTab(cuTitle)}!A20:H${endS}`, values: stdRows });
      }

      const startR = 29;
      const sampleRows = gr.unitCells.map((c, ci) => {
        const rn = startR + ci;
        if (cubu.cuMethod === 'wv') {
          return [c.unitNo || (ci + 1), isFinite(c.area) ? c.area : '', ci === 0 ? fExpr(`=AVERAGE(B${startR}:B${startR + gr.unitCells.length - 1})`) : '', ci === 0 ? fNum(toNum(cubu.wvAssayPct) || 100) : '', '', '', '', fExpr(`=B${rn}*$D$${startR}/$C$${startR}`)];
        }
        const fH = fExpr(`=(B${rn}/$E$20)*($B$20/$F$${startR})*($E$${startR}/$D$${startR})*$G$${startR}`);
        return [c.unitNo || (ci + 1), isFinite(c.area) ? c.area : '', ci === 0 ? (firstStdSt?.ws || '') : '', ci === 0 ? fValOrExpr(firstStdSt?.dsRaw || firstStdSt?.ds || p.defaultDs) : '', ci === 0 ? fNum(gr.du) : '', ci === 0 ? fNum(gr.L) : '', ci === 0 ? fNum(potEff) : '', fH];
      });
      const endR = startR + Math.max(0, sampleRows.length - 1);
      updates.push({ range: `${quoteTab(cuTitle)}!A${startR}:H${endR}`, values: sampleRows });
      const avgR = endR + 1;
      const sdR = avgR + 1;
      updates.push({
        range: `${quoteTab(cuTitle)}!A${avgR}:H${avgR + 2}`,
        values: [
          ['Rata-rata', '', '', '', '', '', '', fExpr(`=AVERAGE(H${startR}:H${endR})`)],
          ['SD', '', '', '', '', '', '', fExpr(`=STDEV(H${startR}:H${endR})`)], // Also fixes original Coat template bug!
          ['%RSD', '', '', '', '', '', '', fExpr(`=H${sdR}/H${avgR}*100`)]
        ]
      });

      if (avTab) {
        const avT = avTab.properties.title;
        const lowerLim = toNum(cubu.cuLowerSpec) || 90.0;
        const upperLim = toNum(cubu.cuUpperSpec) || 110.0;
        const Tval = toNum(cubu.cuTargetT) || 100.0;
        const L1 = toNum(cubu.cuL1) || 15.0;
        const L2 = toNum(cubu.cuL2) || 25.0;
        const defaultT = (lowerLim + upperLim) / 2;
        const l6Val = Math.abs(Tval - defaultT) > 0.01 ? fNum(Tval) : fExpr(`=IF(OR($H$5=""${fArgSep}$H$6="")${fArgSep}"Insufficient data"${fArgSep}($H$5+$H$6)/2)`);
        const end10 = Math.min(endR, startR + 9);

        updates.push(
          { range: `${quoteTab(avT)}!H5:H6`, values: [[fNum(lowerLim)], [fNum(upperLim)]] },
          { range: `${quoteTab(avT)}!L6`, values: [[l6Val]] },
          { range: `${quoteTab(avT)}!H8:H9`, values: [[fNum(L1)], [fNum(L2)]] },
          { range: `${quoteTab(avT)}!H14:H15`, values: [[fExpr(`=AVERAGE('${cuTitle}'!H${startR}:H${end10})`)], [fExpr(`=STDEV('${cuTitle}'!H${startR}:H${end10})`)]] },
          { range: `${quoteTab(avT)}!H17:H18`, values: [
            [fExpr(`=IF(OR($H$14=""${fArgSep}$H$5=""${fArgSep}$H$6="")${fArgSep}""${fArgSep}IF($H$14<=98.5${fArgSep}98.5${fArgSep}IF($H$14<=MAX($L$6${fArgSep}101.5)${fArgSep}$H$14${fArgSep}MAX($L$6${fArgSep}101.5))))`)],
            [fExpr(`=IF(OR($H$14=""${fArgSep}$H$15=""${fArgSep}$H$17=""${fArgSep}$H$8="")${fArgSep}""${fArgSep}ABS($H$14-$H$17)+2.4*$H$15)`)]
          ] },
          { range: `${quoteTab(avT)}!H20`, values: [[fExpr(`=IF(OR($H$15=""${fArgSep}$H$14=""${fArgSep}$H$17=""${fArgSep}$H$18="")${fArgSep}"Insufficient data"${fArgSep}IF($H$18<$H$8+0.05${fArgSep}"Pass, stop here"${fArgSep}"Does not pass; proceed to step 2"))`)]] }
        );
        if (gr.unitCells.length >= 30) {
          updates.push(
            { range: `${quoteTab(avT)}!H25:H26`, values: [[fExpr(`='${cuTitle}'!H${avgR}`)], [fExpr(`='${cuTitle}'!H${sdR}`)]] },
            { range: `${quoteTab(avT)}!H28:H29`, values: [[fExpr(`=MIN('${cuTitle}'!H${startR}:H${endR})`)], [fExpr(`=MAX('${cuTitle}'!H${startR}:H${endR})`)]] },
            { range: `${quoteTab(avT)}!H31:H32`, values: [
              [fExpr(`=IF(OR($H$25=""${fArgSep}$H$5=""${fArgSep}$H$6="")${fArgSep}""${fArgSep}IF($H$25<=98.5${fArgSep}98.5${fArgSep}IF($H$25<=MAX($L$6${fArgSep}101.5)${fArgSep}$H$25${fArgSep}MAX($L$6${fArgSep}101.5))))`)],
              [fExpr(`=IF(OR($H$25=""${fArgSep}$H$26=""${fArgSep}$H$31=""${fArgSep}$H$8="")${fArgSep}""${fArgSep}ABS($H$25-$H$31)+2*$H$26)`)]
            ] },
            { range: `${quoteTab(avT)}!H34:H35`, values: [[fExpr(`=ROUND((1-0.01*$H$9)*$H$31${fArgSep}1)`)], [fExpr(`=ROUND((1+0.01*$H$9)*$H$31${fArgSep}1)`)]] },
            { range: `${quoteTab(avT)}!H37`, values: [[fExpr(`=IF($H$32<($H$8+0.05)${fArgSep}IF(AND($H$28>=($H$34-0.05)${fArgSep}$H$29<($H$35+0.05))${fArgSep}"Passes"${fArgSep}"Fails")${fArgSep}"Fails")`)]] }
          );
        }
        const critAvCell = gr.unitCells.length >= 30 ? 'H32' : 'H18';
        updates.push({ range: `${quoteTab(cuTitle)}!D${sdR + 5}`, values: [[fExpr(`='${avT}'!${critAvCell}`)]] });
      }

      if (!opts.isNewCopy && coverSheet) {
        const ct = coverSheet.properties.title;
        const cRow = isCoat ? 32 : 21;
        updates.push(
          { range: `${quoteTab(ct)}!B3:B7`, values: [[`: ${p.sampleName || '-'}`], [`: ${p.sampleBatch || '-'}`], [`: ${p.projectName || '-'}`], [`: ${p.analysisDate || '-'}`], [`: ${p.methodRef || '-'}`]] },
          { range: `${quoteTab(ct)}!C${cRow}`, values: [[`Avg ${fmt(gr.avRes?.mean, 1)}% · SD ${fmt(gr.avRes?.sd, 2)}% · AV ${fmt(gr.avRes?.avRounded, 1)}`]] },
          { range: `${quoteTab(ct)}!E${cRow}`, values: [[`AV ≤ ${cubu.cuL1 || '15.0'}`]] }
        );
      }
    }
  }

  if (opts.isNewCopy && keptSheetIds.size > 0) {
    const delReqs = sheets.filter(s => !keptSheetIds.has(s.properties.sheetId)).map(s => ({ deleteSheet: { sheetId: s.properties.sheetId } }));
    if (delReqs.length) await call(SHEETS, 'update_spreadsheet', { spreadsheetId, requests: delReqs });
  }
  if (updates.length) await call(SHEETS, 'batch_update_values', { spreadsheetId, data: updates });
  return { tabTitle: getActiveCubuDbTab() };
}

async function executeSheetsExport(mode) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  if (S.busy) return;
  S.busy = true;
  const wrap = $('#exportProgressWrap'), bar = $('#exportProgressBar'), lbl = $('#exportProgressLabel'), pct = $('#exportProgressPct');
  const setP = (v, t) => { if (wrap) wrap.style.display = 'block'; if (bar) bar.style.width = `${v}%`; if (lbl) lbl.textContent = t; if (pct) pct.textContent = `${v}%`; };
  setP(20, 'Menyiapkan ekspor CU/BU…');
  try {
    let targetId = '', title = `Laporan ${cubu.mode} - ${p.sampleName || 'Produk'}`;
    if (mode === 'existing') {
      const raw = ($('#existingSheetInput')?.value || '').trim();
      const m = raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
      targetId = m ? m[1] : raw;
      if (!targetId) throw new Error('Tempel link atau ID Spreadsheet tujuan.');
      markCreated(targetId);
      assertWritable(targetId);
      await populateMasterKadarTab(targetId, res, { isNewCopy: false });
      log('Berhasil memperbarui tab laporan & Cover!', 'o');
    } else {
      assertTemplate(CONFIG.masterTemplate);
      const cp = await call(DRIVE, 'copy_file', { fileId: CONFIG.masterTemplate, title, parentId: S.outputFolderId || CONFIG.outputFolder });
      targetId = cp.id;
      markCreated(targetId);
      await populateMasterKadarTab(targetId, res, { isNewCopy: true });
      S.exportedSheets.unshift({ id: targetId, title, url: `https://docs.google.com/spreadsheets/d/${targetId}/edit`, at: new Date().toISOString() });
      lsSet('andev_cubu_sheets', JSON.stringify(S.exportedSheets.slice(0, 20)));
      log(`Spreadsheet baru berhasil dibuat: ${title}`, 'o');
    }
    setP(100, 'Selesai!');
    const outBox = $('#sendOut');
    if (outBox) outBox.prepend(h('div', { class: 'p5-result-item banner ok', style: 'display:flex;justify-content:space-between;align-items:center;gap:10px' },
      h('b', null, `✓ ${title}`),
      h('a', { href: `https://docs.google.com/spreadsheets/d/${targetId}/edit`, target: '_blank', rel: 'noopener', class: 'btn primary small' }, 'Buka Google Sheet ↗')
    ));
  } catch (err) {
    if (wrap) wrap.style.display = 'none';
    log(`GAGAL ekspor: ${err?.message || String(err)}`, 'e');
  } finally {
    S.busy = false;
    renderSend();
  }
}

// ==================== SESSION JSON SAVE / LOAD ====================
function saveSessionJson() {
  const payload = {
    module: 'cubu', version: APP_VERSION, savedAt: new Date().toISOString(),
    params: S.params, stdParams: S.stdParams, pointParams: S.pointParams,
    repWeights: S.repWeights, buVialWeights: S.buVialWeights, groupMeta: S.groupMeta,
    vierordtFileRole: S.vierordtFileRole, rowEdits: S.rowEdits,
    manualUksRows: S.manualUksRows, customGroups: S.customGroups, sessionAiNameMap: S.sessionAiNameMap,
    files: (S.files || []).map(f => ({ name: f.name, kind: f.kind, rows: f.rows, parsed: f.parsed, map: f.map, meta: f.meta }))
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  a.download = `Sesi_CUBU_${(S.params?.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.json`;
  a.click();
}

async function loadSessionJson(fileList) {
  const f = fileList && fileList[0];
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    if (obj.params) { S.params = { ...createBlankParams(), ...obj.params }; ensureCubuCfg(S.params); }
    if (obj.stdParams) S.stdParams = obj.stdParams;
    if (obj.pointParams) S.pointParams = obj.pointParams;
    if (obj.repWeights) S.repWeights = obj.repWeights;
    if (obj.buVialWeights) S.buVialWeights = obj.buVialWeights;
    if (obj.groupMeta) S.groupMeta = obj.groupMeta;
    if (obj.vierordtFileRole) S.vierordtFileRole = obj.vierordtFileRole;
    if (obj.rowEdits) S.rowEdits = obj.rowEdits;
    if (obj.manualUksRows) S.manualUksRows = obj.manualUksRows;
    if (obj.customGroups) S.customGroups = obj.customGroups;
    if (obj.sessionAiNameMap) S.sessionAiNameMap = obj.sessionAiNameMap;
    if (Array.isArray(obj.files)) S.files = obj.files;
    rebuild();
  } catch (err) {
    await askNotice(`File sesi tidak valid: ${err?.message || String(err)}`);
  }
}
