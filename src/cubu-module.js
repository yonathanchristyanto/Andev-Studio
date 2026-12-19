// ==================== FASE 2: BU DAN CU STUDIO (BLEND UNIFORMITY & CONTENT UNIFORMITY USP <905>) ====================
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
  { key: 'Bawah Kanan', row: 2, col: 2, rank: 10, short: 'BKn' }
];

function createDefaultCubuConfig() {
  return {
    mode: 'BU', // 'BU' | 'CU'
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
    stdWs: partial.stdWs || partial.ws || '',
    ws: partial.ws || partial.stdWs || '',
    ds: partial.ds || '',
    du: partial.du || '',
    duOverride: partial.duOverride || partial.du || '',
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
    instrument: 'HPLC',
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
    defaultBj: '',
    autoFillDu: true,
    critRsdMax: '2.0',
    critBsMin: '98.0',
    critBsMax: '102.0',
    specMin: '90.0',
    specMax: '110.0',
    evalTailing: true,
    useTailCrit: true,
    critTailSource: 'mean',
    critTailMin: '0.8',
    critTailMax: '1.5',
    evalPlates: true,
    usePlatesCrit: true,
    critPlatesMin: '2000',
    sstRules: [
      { id: 'sst_std_rsd', source: 'std', sourceMatch: '', param: 'rsd', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' },
      { id: 'sst_std_tail', source: 'std', sourceMatch: '', param: 'tail', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' },
      { id: 'sst_std_plates', source: 'std', sourceMatch: '', param: 'plates', op: 'min', min: '2000', max: '', manualVal: '', customLabel: '' }
    ],
    _stdDbItem: null,
    _methodDbMeta: null,
    _loadedMethodName: '',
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

function detectCubuRowType(rawName, fileName = '', fallbackMode = 'BU') {
  const n = String(rawName || '').trim();
  const fnNorm = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_.-]+/g, ' ');
  const rowExplicitBu = /\b(?:bu|blend(?:\s*unif(?:ormity)?)?|mixing|granul|bin\s*blender|hopper)\b/i.test(n);
  const rowExplicitCu = /\b(?:cu|content\s*unif(?:ormity)?|core|inti|coat(?:ed|ing)?|salut|tablet|kaplet|kapsul)\b/i.test(n) || /\b(?:unit|u)\s*[-_#]?\s*\d{1,2}\b/i.test(n);
  if (rowExplicitBu && !rowExplicitCu) return 'BU';
  if (rowExplicitCu && !rowExplicitBu) return 'CU';
  if (detectBuPosition(n)) return 'BU';
  const fnBu = /\b(?:bu|blend(?:\s*unif(?:ormity)?)?|mixing|granul)\b/i.test(fnNorm);
  const fnCu = /\b(?:cu|content\s*unif(?:ormity)?|core|inti|coat(?:ed|ing)?|salut)\b/i.test(fnNorm);
  if (fnBu && !fnCu) return 'BU';
  if (fnCu && !fnBu) return 'CU';
  return fallbackMode === 'CU' ? 'CU' : 'BU';
}

function getGroupType(g, cubu) {
  if (g && S.groupTypeOverrides && (S.groupTypeOverrides[g.id] === 'BU' || S.groupTypeOverrides[g.id] === 'CU')) {
    return S.groupTypeOverrides[g.id];
  }
  if (g && (g.groupType === 'BU' || g.groupType === 'CU')) return g.groupType;
  return (cubu && cubu.mode === 'CU') ? 'CU' : 'BU';
}

function hasMixedBuCu(groups) {
  if (!Array.isArray(groups) || groups.length < 2) return false;
  const types = new Set(groups.map(g => g.groupType || 'BU'));
  return types.has('BU') && types.has('CU');
}

function detectCuZone(str) {
  const s = String(str || '').trim();
  if (/\b(?:awal|start|init(?:ial)?)\b/i.test(s)) return 'Awal';
  if (/\b(?:atas|top|upper)\b/i.test(s)) return 'Atas';
  if (/\b(?:tengah|mid(?:dle)?|center)\b/i.test(s)) return 'Tengah';
  if (/\b(?:bawah|bot(?:tom)?|lower)\b/i.test(s)) return 'Bawah';
  if (/\b(?:akhir|final|end)\b/i.test(s)) return 'Akhir';
  return '';
}

function classifyAssayRow(rawName, fileName = '', contextHint = null) {
  const n = String(rawName || '').trim();
  const low = n.toLowerCase();
  const fnNorm = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_.-]+/g, ' ');
  const fLow = fnNorm.toLowerCase();
  const cubu = ensureCubuCfg(S.params || createBlankParams());
  const defaultMode = cubu.mode || 'BU';
  const rowType = detectCubuRowType(n, fileName, defaultMode);

  const mapToSample = (ovObj) => {
    const gType = (ovObj.groupType === 'BU' || ovObj.groupType === 'CU')
      ? ovObj.groupType
      : (/^cu\b|content\s*unif|core|coat|unit/i.test(ovObj.groupName || ovObj.group || '') ? 'CU'
        : (/^bu\b|mixing|blend|granul/i.test(ovObj.groupName || ovObj.group || '') ? 'BU' : rowType));
    const gName = ovObj.groupName || ovObj.group || (gType === 'BU' ? 'Mixing Awal' : 'Content Uniformity');
    const ptName = ovObj.pointName || ovObj.point || 'Utama';
    const pos = gType === 'BU' ? (detectBuPosition(ovObj.posKey || ptName || n) || null) : null;
    const rNo = ovObj.repNo || ovObj.rep || (pos ? pos.rank : 1);
    const lbl = ovObj.repLabel || (pos ? pos.key : `Unit ${rNo}`);
    return { kind: 'sample', groupType: gType, groupName: gName, pointName: ptName, posKey: ovObj.posKey || lbl, posMeta: pos, repNo: rNo, repLabel: lbl, cuZone: '' };
  };

  const ov = (S.sessionAiNameMap && (S.sessionAiNameMap[`${fileName}::${rawName}`] || S.sessionAiNameMap[rawName])) || null;
  if (ov) {
    const t = ov.type || ov.action;
    if (t === 'ignore') return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'uks') return { kind: 'uks', setName: ov.setName || 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'std') return { kind: 'std', stdName: ov.stdName || 'Standar', stdScope: ov.stdScope || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'bsMid' || t === 'bsEnd') return { kind: t, stdName: ov.stdName || '', stdScope: ov.stdScope || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'sample') return mapToSample(ov);
  }

  const prefKey = typeof normAssayPrefix === 'function' ? normAssayPrefix(n) : '';
  const prefOv = prefKey ? ((S.sessionPrefixMap && S.sessionPrefixMap[prefKey]) || (S.prefixAliases && S.prefixAliases[prefKey])) : null;
  if (prefOv) {
    const t = prefOv.action || prefOv.type;
    if (t === 'ignore') return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'uks') return { kind: 'uks', setName: prefOv.setName || 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'std') return { kind: 'std', stdName: prefOv.stdName || 'Standar', stdScope: prefOv.stdScope || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'bsMid' || t === 'bsEnd') return { kind: t, stdName: prefOv.stdName || '', stdScope: prefOv.stdScope || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (t === 'sample') return mapToSample(prefOv);
  }

  const isBlankFile = /\b(?:blank|blko|blk)\b/i.test(fLow);
  if (/\b(?:blank|blko|blk|blangko|pelarut|diluent|placebo|mobile\s*phase|solv(?:ent)?|wash|equilib)\b/i.test(low) || (!n && isBlankFile)) {
    return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  if (/\b(?:uks|sst|system\s*suit|suitability|kesesuaian|sensitivity|loq)\b/i.test(low)) {
    return { kind: 'uks', setName: /\bsst\b|suitability/i.test(low) ? 'SST' : 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }
  if (/\b(?:(?:bs|bracketing|std|standar|standard|check\s*std)\s*[-_]?\s*(?:mid|tengah)|mid\s*std)\b/i.test(low)) {
    return { kind: 'bsMid', stdName: '', stdScope: '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }
  if (/\b(?:(?:bs|bracketing|std|standar|standard)\s*[-_]?\s*(?:end|akhir)|check\s*std|std\s*check|end\s*std)\b/i.test(low)) {
    return { kind: 'bsEnd', stdName: '', stdScope: '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  const rowHasExplicitBuWord = /\b(?:bu|blend(?:\s*unif(?:ormity)?)?|mixing|granul)\b/i.test(low);
  const rowHasExplicitCuWord = /\b(?:cu|content\s*unif(?:ormity)?|core|inti|coat(?:ed|ing)?|salut)\b/i.test(low);
  const fnHasExplicitBu = /\b(?:bu|blend(?:\s*unif(?:ormity)?)?|mixing|granul)\b/i.test(fLow);
  const fnHasExplicitCu = /\b(?:cu|content\s*unif(?:ormity)?|core|inti|coat(?:ed|ing)?|salut)\b/i.test(fLow);
  const stdScope = (rowHasExplicitBuWord && !rowHasExplicitCuWord) ? 'BU'
    : ((rowHasExplicitCuWord && !rowHasExplicitBuWord) ? 'CU'
      : ((fnHasExplicitBu && !fnHasExplicitCu) ? 'BU'
        : ((fnHasExplicitCu && !fnHasExplicitBu) ? 'CU' : '')));

  const explicitStdWord = /\b(?:std|standard|standar|baku|cal|kalibrasi|kurva|level|lvl|stock|ws|rs)\b/i.test(low);
  const explicitSampleWord = /\b(?:samp(?:el|le)|mixing|atas|tengah|bawah|dead\s*spot|core|coat|unit\s*\d+|bu|cu)\b/i.test(low);
  const isStdRow = explicitStdWord
    ? !/\b(?:samp(?:el|le)|mixing|atas|bawah|dead\s*spot)\b/i.test(low)
    : (/\b(?:std|standar|standard|cal|kurva)\b/i.test(fLow) && !explicitSampleWord && !/\b(?:cu\s*\d+|bu\s*\d+|u\d+)\b/i.test(low));
  if (isStdRow) {
    const compTag = contextHint?.compound || '';
    const scopeLabel = stdScope || defaultMode;
    const stdNm = compTag ? `Standar ${compTag}` : `Standar ${scopeLabel}`;
    return { kind: 'std', stdName: stdNm, stdScope, groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  const bNo = extractBatchFromString(n) || extractBatchFromString(fileName);

  if (rowType === 'BU') {
    const rowAkhir = /\b(?:akhir|final|end\s*mix)\b/i.test(n);
    const rowAwal = /\b(?:awal|init(?:ial)?|start\s*mix)\b/i.test(n);
    const fnAkhir = /\b(?:mixing\s*akhir|akhir|final)\b/i.test(fLow);
    const fnAwal = /\b(?:mixing\s*awal|awal|init(?:ial)?)\b/i.test(fLow);
    let groupName = 'Mixing Awal';
    if (rowAkhir && !rowAwal) groupName = 'Mixing Akhir';
    else if (rowAwal && !rowAkhir) groupName = 'Mixing Awal';
    else if (!rowAwal && !rowAkhir && fnAkhir && !fnAwal) groupName = 'Mixing Akhir';
    else if (!rowAwal && !rowAkhir && fnAwal && !fnAkhir) groupName = 'Mixing Awal';
    else if (bNo) groupName = `BU ${bNo}`;

    const pos = detectBuPosition(n);
    let repNo = pos ? pos.rank : 1;
    let repLabel = pos ? pos.key : n;
    let posMeta = pos;
    if (!pos) {
      const cleanedNoStage = n.replace(/\b(?:awal|akhir|final|mixing|init(?:ial)?|rep(?:likat)?\s*\d+)\b/ig, ' ').replace(/\s+/g, ' ').trim();
      const trailM = cleanedNoStage.match(/(?:^|[\s_\-#])(\d{1,2})(?:\s*(?:rep\d*|r\d*))?$/i);
      const midM = !trailM ? cleanedNoStage.match(/(?:^|[\s_\-#])(\d{1,2})(?=\s|$)(?!\s*(?:mg|g|ml|mcg|%|jam|mnt|min))/i) : null;
      const mNum = trailM || midM;
      if (mNum) {
        const idx = parseInt(mNum[1], 10);
        if (idx >= 1 && idx <= BU_POSITIONS.length) {
          repNo = idx;
          repLabel = BU_POSITIONS[idx - 1].key;
          posMeta = BU_POSITIONS[idx - 1];
        }
      }
    }
    return { kind: 'sample', groupType: 'BU', groupName, pointName: 'Utama', posKey: repLabel, posMeta, repNo, repLabel, batch: bNo };
  }

  // CU Mode: Core vs Coat vs CU <Batch> vs Content Uniformity + Unit Index 1..30
  const rowCore = /\b(?:core|inti)\b/i.test(n);
  const rowCoat = /\b(?:coat(?:ed|ing)?|salut)\b/i.test(n);
  const fnCore = /\b(?:core|inti)\b/i.test(fLow);
  const fnCoat = /\b(?:coat(?:ed|ing)?|salut)\b/i.test(fLow);
  let groupName = 'Content Uniformity';
  if (rowCore && !rowCoat) groupName = 'Sampel Core';
  else if (rowCoat && !rowCore) groupName = 'Sampel Coat';
  else if (!rowCore && !rowCoat && fnCore && !fnCoat) groupName = 'Sampel Core';
  else if (!rowCore && !rowCoat && fnCoat && !fnCore) groupName = 'Sampel Coat';
  else if (bNo) groupName = `CU ${bNo}`;

  const cuZone = detectCuZone(n);

  let repNo = 0;
  const uM = n.match(/\b(?:unit|cu|u|tab(?:let)?|kap(?:let|sul)?|samp(?:el|le)?|awal|tengah|akhir|atas|bawah)\s*[-_#]?\s*(\d{1,2})\b/i)
    || n.match(/\((\d{1,2})\)/)
    || n.match(/(?:^|[\s_\-#])(\d{1,2})(?:\s*(?:rep\d*|r\d*))?$/i);
  if (uM) {
    const cand = parseInt(uM[1], 10);
    if (cand >= 1 && cand <= 30) repNo = cand;
  }
  if (!repNo) repNo = 1;
  return { kind: 'sample', groupType: 'CU', groupName, pointName: 'Utama', repNo, repLabel: `Unit ${repNo}`, cuZone, batch: bNo };
}

function buildAssayModel() {
  const activeFiles = (S.files || []).filter(f => f && !isFileIgnored(f.name));
  const rawRows = [];
  activeFiles.forEach(f => {
    const rows = fileRows(f);
    rows.forEach((r, idx) => {
      const rowKey = `${f.name}::${idx}`;
      const ed = (S.rowEdits && S.rowEdits[rowKey]) || {};
      if (ed._deleted) return;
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

  // Metadata autofill (hanya bila masih kosong)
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

  // Compound Roles (mematuhi getCompoundCfg seperti Assay v1.5.0)
  const detectedCompounds = [...new Set(workingRows.map(r => String(r.compound || '').trim()).filter(Boolean))];
  const analyteCmps = [];
  const sumCmps = [];
  let explicitIsCmp = '';
  detectedCompounds.forEach(c => {
    const cfg = getCompoundCfg(c);
    if (cfg.role === 'ignore') return;
    if (cfg.role === 'is') { if (!explicitIsCmp) explicitIsCmp = c; }
    else if (cfg.role === 'sum') sumCmps.push(c);
    else analyteCmps.push(c);
  });

  if (detectedCompounds.length >= 2 && p.isCompoundName && detectedCompounds.includes(p.isCompoundName)) {
    explicitIsCmp = p.isCompoundName;
  }

  const effectivePeakMode = (p.peakMode && p.peakMode !== 'auto')
    ? p.peakMode
    : (explicitIsCmp && analyteCmps.length <= 1 ? 'is'
      : (sumCmps.length > 0 && analyteCmps.length <= 1 ? 'sum_peaks'
        : (analyteCmps.length >= 2 ? 'fdc' : 'single')));

  const isCompoundName = (effectivePeakMode === 'is')
    ? (explicitIsCmp || detectedCompounds.find(c => /\b(?:is|istd|internal\s*std|baku\s*dalam)\b/i.test(c)) || '')
    : '';
  const isActive = effectivePeakMode === 'is' && Boolean(isCompoundName);
  const nonIsCompounds = detectedCompounds.filter(c => c !== isCompoundName && getCompoundCfg(c).role !== 'ignore');
  const sumActive = effectivePeakMode === 'sum_peaks' && nonIsCompounds.length >= 2;
  const analyteNames = sumActive ? [analyteCmps[0] || nonIsCompounds[0]] : (analyteCmps.length ? analyteCmps : nonIsCompounds);
  const isFdc = ((effectivePeakMode === 'fdc' && analyteNames.length >= 2) || (Array.isArray(p.analytes) && p.analytes.length >= 2 && effectivePeakMode !== 'single' && !isActive && !sumActive)) && p.quantMode !== 'vierordt';

  function assemblePartition(rowsList, stdFallbackLabel = `Standar ${cubu.mode}`, contextHint = null) {
    const uksMap = new Map();
    const rawStdByFile = new Map();
    const classifiedSamples = [];
    const groupMap = new Map();
    const unassigned = [];

    (S.manualUksRows || []).forEach((mr, mi) => {
      if (!uksMap.has('UKS')) uksMap.set('UKS', { id: 'uks_UKS', name: 'UKS', file: 'Manual', sourceFiles: [], compound: mr.compound || '', rows: [] });
      const uo = uksMap.get('UKS');
      if (mr.compound && !uo.compound) uo.compound = mr.compound;
      const rk = mr.rowKey || `manual_uks_${mi}`;
      const ed = (S.rowEdits && S.rowEdits[rk]) || {};
      uo.rows.push({
        ...mr, rowKey: rk,
        name: ed.name !== undefined ? ed.name : (mr.name || `UKS Manual ${mi + 1}`),
        rt: ed.rt !== undefined ? toNum(ed.rt) : toNum(mr.rt),
        area: ed.area !== undefined ? toNum(ed.area) : toNum(mr.area),
        tail: ed.tail !== undefined ? toNum(ed.tail) : toNum(mr.tail),
        res: ed.res !== undefined ? toNum(ed.res) : toNum(mr.res),
        pv: ed.pv !== undefined ? toNum(ed.pv) : toNum(mr.pv),
        plates: ed.plates !== undefined ? toNum(ed.plates) : toNum(mr.plates)
      });
    });

    if (Array.isArray(S.manualStdRows) && S.manualStdRows.length) {
      const msRows = S.manualStdRows.map((mr, mi) => {
        const rk = mr.rowKey || `manual_std_${mi}`;
        const ed = (S.rowEdits && S.rowEdits[rk]) || {};
        return {
          ...mr, rowKey: rk, file: 'Manual',
          name: ed.name !== undefined ? ed.name : (mr.name || `Standar ${mi + 1}`),
          rt: ed.rt !== undefined ? toNum(ed.rt) : toNum(mr.rt),
          area: ed.area !== undefined ? toNum(ed.area) : toNum(mr.area),
          area2: ed.area2 !== undefined ? toNum(ed.area2) : toNum(mr.area2),
          tail: ed.tail !== undefined ? toNum(ed.tail) : toNum(mr.tail),
          plates: ed.plates !== undefined ? toNum(ed.plates) : toNum(mr.plates)
        };
      });
      rawStdByFile.set('Manual', { file: 'Manual', stdName: stdFallbackLabel, stdScope: '', sourceFiles: ['Manual'], stdRows: msRows, bsMidRows: [], bsEndRows: [] });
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
        const fKey = r.file || 'Manual';
        if (!rawStdByFile.has(fKey)) {
          rawStdByFile.set(fKey, {
            file: fKey,
            stdName: cls.stdName || stdFallbackLabel,
            stdScope: cls.stdScope || '',
            sourceFiles: r.file ? [r.file] : [],
            stdRows: [], bsMidRows: [], bsEndRows: []
          });
        }
        const fg = rawStdByFile.get(fKey);
        if (cls.stdScope && !fg.stdScope) fg.stdScope = cls.stdScope;
        if (cls.kind === 'std') fg.stdRows.push(r);
        else if (cls.kind === 'bsMid') fg.bsMidRows.push(r);
        else fg.bsEndRows.push(r);
        return;
      }
      if (cls.kind === 'sample') {
        classifiedSamples.push({ r, cls });
        return;
      }
      unassigned.push(r);
    });

    // Multi-file standard assembly (separate per BU/CU file when distinct scopes or >=3 std rows each)
    let anchorStds = [];
    const orphanStds = [];
    for (const fg of rawStdByFile.values()) {
      if (fg.stdRows.length > 0) anchorStds.push(fg);
      else orphanStds.push(fg);
    }
    const distinctScopes = new Set(anchorStds.map(a => a.stdScope).filter(Boolean));
    const hasBothBuCuStd = distinctScopes.has('BU') && distinctScopes.has('CU');
    if (anchorStds.length > 1 && !hasBothBuCuStd && anchorStds.every(a => a.stdRows.length <= 2)) {
      const base = anchorStds[0];
      for (let k = 1; k < anchorStds.length; k++) {
        const extra = anchorStds[k];
        base.stdRows.push(...extra.stdRows);
        base.bsMidRows.push(...extra.bsMidRows);
        base.bsEndRows.push(...extra.bsEndRows);
        (extra.sourceFiles || []).forEach(fn => { if (fn && !base.sourceFiles.includes(fn)) base.sourceFiles.push(fn); });
      }
      anchorStds = [base];
    }
    if (!anchorStds.length && orphanStds.length) anchorStds.push(orphanStds.shift());
    orphanStds.forEach(orp => {
      const target = (orp.stdScope && anchorStds.find(a => a.stdScope === orp.stdScope)) || anchorStds[0];
      if (target) {
        target.bsMidRows.push(...orp.bsMidRows);
        target.bsEndRows.push(...orp.bsEndRows);
        (orp.sourceFiles || []).forEach(fn => { if (fn && !target.sourceFiles.includes(fn)) target.sourceFiles.push(fn); });
      }
    });
    const stdSets = anchorStds.map((a, idx) => {
      const compSlug = contextHint?.compound ? `${String(contextHint.compound).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 18)}_` : '';
      const baseNm = a.stdScope ? `Standar ${a.stdScope}` : (a.stdName || stdFallbackLabel);
      const dispName = anchorStds.length > 1 ? `${baseNm} (${a.file})` : (a.stdName || baseNm);
      const stdId = `std_${compSlug}${idx + 1}_${(a.stdScope || 'gen')}_${String(a.file || idx).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 24)}`;
      const omitMid = Boolean(S.omittedBracketing && S.omittedBracketing[`${stdId}|mid`]);
      const omitEnd = Boolean(S.omittedBracketing && S.omittedBracketing[`${stdId}|end`]);
      return {
        id: stdId,
        name: dispName,
        stdScope: a.stdScope || '',
        file: a.sourceFiles.length ? a.sourceFiles.join(' + ') : a.file,
        sourceFiles: [...a.sourceFiles],
        stdRows: a.stdRows,
        bsMidRows: omitMid ? [] : a.bsMidRows,
        bsEndRows: omitEnd ? [] : a.bsEndRows
      };
    });

    // Check if any CU group has >=2 distinct zones with overlapping unit numbers (e.g., Awal 1..10 & Akhir 1..10)
    const cuZoneByGroup = new Map();
    classifiedSamples.forEach(({ cls }) => {
      if (cls.groupType !== 'CU' || !cls.cuZone) return;
      const gKeyRaw = `CU::${cls.groupName || 'Content Uniformity'}`;
      if (!cuZoneByGroup.has(gKeyRaw)) cuZoneByGroup.set(gKeyRaw, new Map());
      const zm = cuZoneByGroup.get(gKeyRaw);
      if (!zm.has(cls.cuZone)) zm.set(cls.cuZone, new Set());
      zm.get(cls.cuZone).add(cls.repNo || 1);
    });
    const splitCuGroups = new Set();
    for (const [gk, zm] of cuZoneByGroup.entries()) {
      if (zm.size < 2) continue;
      const seenUnits = new Set();
      let overlap = false;
      for (const uSet of zm.values()) {
        for (const u of uSet) {
          if (seenUnits.has(u)) { overlap = true; break; }
          seenUnits.add(u);
        }
        if (overlap) break;
      }
      if (overlap) splitCuGroups.add(gk);
    }

    // Check multi-batch separation inside generic BU/CU stage names
    const batchesByBuStage = new Map();
    classifiedSamples.forEach(({ cls }) => {
      if (cls.batch && /^(?:Mixing Awal|Mixing Akhir|Sampel Core|Sampel Coat)$/.test(cls.groupName || '')) {
        const k = `${cls.groupType}::${cls.groupName}`;
        if (!batchesByBuStage.has(k)) batchesByBuStage.set(k, new Set());
        batchesByBuStage.get(k).add(cls.batch);
      }
    });

    classifiedSamples.forEach(({ r, cls }) => {
      const gType = cls.groupType === 'CU' ? 'CU' : 'BU';
      let gName = cls.groupName || (gType === 'BU' ? 'Mixing Awal' : 'Content Uniformity');
      const rawKey = `${gType}::${gName}`;
      const batchSet = batchesByBuStage.get(rawKey);
      if (batchSet && batchSet.size >= 2 && cls.batch) {
        gName = `${gName} (${cls.batch})`;
      }
      if (gType === 'CU' && splitCuGroups.has(rawKey) && cls.cuZone) {
        gName = `${gName} — ${cls.cuZone}`;
      }
      const gMapKey = `${gType}::${gName}`;
      if (!groupMap.has(gMapKey)) {
        const gid = `grp_${gType.toLowerCase()}_${gName.replace(/[^A-Za-z0-9]+/g, '_')}`;
        groupMap.set(gMapKey, { id: gid, name: gName, origName: gName, groupType: gType, stdId: '', pointsMap: new Map(), file: r.file, sourceFiles: [], isManual: false });
      }
      const g = groupMap.get(gMapKey);
      if (r.file && !g.sourceFiles.includes(r.file)) g.sourceFiles.push(r.file);
      const ptKey = cls.pointName || 'Utama';
      if (!g.pointsMap.has(ptKey)) {
        g.pointsMap.set(ptKey, { id: `${g.id}::${ptKey}`, name: ptKey, reps: [] });
      }
      const edPos = (S.rowEdits && S.rowEdits[r.rowKey]) || {};
      const ovPos = edPos.posKey ? (detectBuPosition(edPos.posKey) || null) : null;
      g.pointsMap.get(ptKey).reps.push({
        ...r,
        repNo: edPos.repNo || ovPos?.rank || cls.repNo || 1,
        repLabel: edPos.posKey || cls.repLabel || `Unit ${cls.repNo || 1}`,
        posKey: edPos.posKey || cls.posKey || cls.repLabel || `Pos ${cls.repNo || 1}`,
        posMeta: ovPos || cls.posMeta || null
      });
    });

    (S.customGroups || []).forEach(cg => {
      const gType = (cg.groupType === 'BU' || cg.groupType === 'CU') ? cg.groupType : detectCubuRowType(cg.name || '', '', cubu.mode || 'BU');
      const gKey = cg.name || (gType === 'BU' ? 'Mixing Awal' : 'Content Uniformity');
      const gMapKey = `${gType}::${gKey}`;
      const gId = cg.id || `grp_${gType.toLowerCase()}_${gKey.replace(/[^A-Za-z0-9]+/g, '_')}`;
      if (!groupMap.has(gMapKey)) {
        groupMap.set(gMapKey, { id: gId, name: gKey, origName: gKey, groupType: gType, stdId: '', pointsMap: new Map(), file: 'Manual', sourceFiles: [], isManual: true });
      }
      const g = groupMap.get(gMapKey);
      g.isManual = true;
      (cg.points || []).forEach(cp => {
        const ptKey = cp.name || 'Utama';
        if (!g.pointsMap.has(ptKey)) g.pointsMap.set(ptKey, { id: cp.id || `${g.id}::${ptKey}`, name: ptKey, reps: [] });
        const pt = g.pointsMap.get(ptKey);
        if (!pt.reps.length) {
          const isBu = gType === 'BU';
          if (Array.isArray(cp.reps) && cp.reps.length) {
            cp.reps.forEach((mr, i) => {
              const rk = mr.rowKey || `manual::${g.id}::${ptKey}::${i + 1}`;
              const ed = (S.rowEdits && S.rowEdits[rk]) || {};
              const posM = isBu ? (detectBuPosition(mr.posKey || mr.name) || BU_POSITIONS[i] || null) : null;
              const lbl = mr.posKey || (posM ? posM.key : `Unit ${mr.rep || i + 1}`);
              pt.reps.push({
                rowKey: rk,
                name: ed.name !== undefined ? ed.name : (mr.name || lbl),
                file: 'Manual',
                rt: ed.rt !== undefined ? toNum(ed.rt) : toNum(mr.rt),
                area: ed.area !== undefined ? toNum(ed.area) : toNum(mr.area),
                area2: ed.area2 !== undefined ? toNum(ed.area2) : toNum(mr.area2),
                tail: NaN, plates: NaN,
                repNo: mr.repNo || mr.rep || (i + 1),
                repLabel: lbl,
                posKey: lbl,
                posMeta: posM
              });
            });
          } else {
            const nU = Math.max(1, Number(cp.nReps) || 10);
            for (let i = 1; i <= nU; i++) {
              const posMeta = isBu ? (BU_POSITIONS[i - 1] || null) : null;
              const label = posMeta ? posMeta.key : `Unit ${i}`;
              const rk = `manual::${g.id}::${ptKey}::${i}`;
              const ed = (S.rowEdits && S.rowEdits[rk]) || {};
              pt.reps.push({
                rowKey: rk, name: ed.name !== undefined ? ed.name : label, file: 'Manual',
                rt: ed.rt !== undefined ? toNum(ed.rt) : NaN,
                area: ed.area !== undefined ? toNum(ed.area) : NaN,
                area2: ed.area2 !== undefined ? toNum(ed.area2) : NaN,
                tail: NaN, plates: NaN,
                repNo: i, repLabel: label, posKey: label, posMeta
              });
            }
          }
        }
      });
    });

    const firstStdId = stdSets[0] ? stdSets[0].id : '';
    const buCuSortRank = (g) => {
      const tRank = g.groupType === 'BU' ? 0 : 100;
      const nm = String(g.name || '').toLowerCase();
      if (g.groupType === 'BU') return tRank + (/awal/.test(nm) ? 1 : (/akhir|final/.test(nm) ? 2 : 5));
      return tRank + (/core|inti/.test(nm) ? 1 : (/coat|salut/.test(nm) ? 2 : 5));
    };

    const groups = [...groupMap.values()].map(g => {
      const effType = getGroupType(g, cubu);
      const ovName = (S.groupNameOverrides && S.groupNameOverrides[g.id]) ? S.groupNameOverrides[g.id] : g.name;
      // Auto-link std: manual override -> same source file -> matching BU/CU scope -> firstStdId
      let chosenStd = firstStdId;
      if (S.groupStdMap && S.groupStdMap[g.id] && stdSets.find(s => s.id === S.groupStdMap[g.id])) {
        chosenStd = S.groupStdMap[g.id];
      } else if (stdSets.length > 1) {
        const sameFileStd = stdSets.find(s => (s.sourceFiles || []).some(fn => (g.sourceFiles || []).includes(fn)));
        const sameScopeStd = stdSets.find(s => s.stdScope === effType);
        chosenStd = (sameFileStd || sameScopeStd || stdSets[0]).id;
      }

      const points = [...g.pointsMap.values()];
      points.forEach(pt => {
        pt.reps.sort((a, b) => (a.repNo || 0) - (b.repNo || 0));
        if (effType !== g.groupType) {
          pt.reps.forEach((rp, idx) => {
            const edPos = (S.rowEdits && S.rowEdits[rp.rowKey]) || {};
            if (effType === 'BU') {
              const pm = (edPos.posKey && detectBuPosition(edPos.posKey)) || detectBuPosition(rp.name) || BU_POSITIONS[idx] || BU_POSITIONS[BU_POSITIONS.length - 1];
              rp.posMeta = pm;
              rp.posKey = edPos.posKey || (pm ? pm.key : `Pos ${idx + 1}`);
              rp.repLabel = rp.posKey;
              rp.repNo = edPos.repNo || (pm ? pm.rank : idx + 1);
            } else {
              const uNo = rp.repNo || (idx + 1);
              rp.posMeta = null;
              rp.repLabel = `Unit ${uNo}`;
              rp.posKey = `Unit ${uNo}`;
            }
          });
        }
      });
      return { id: g.id, name: ovName, origName: g.origName, groupType: effType, file: g.file, sourceFiles: g.sourceFiles || [], stdId: chosenStd, points, isManual: g.isManual };
    }).sort((a, b) => {
      const ra = buCuSortRank(a), rb = buCuSortRank(b);
      if (ra !== rb) return ra - rb;
      return String(a.name).localeCompare(String(b.name));
    });
    return { uksSets: [...uksMap.values()], stdSets, groups, unassigned };
  }

  let modelRows = workingRows.filter(r => !r.compound || getCompoundCfg(r.compound).role !== 'ignore');
  if (isActive && isCompoundName) {
    const targetName = analyteNames[0] || '';
    const byInj = new Map();
    workingRows.forEach(r => {
      const ik = `${r.file}::${normInjBaseName(r.name)}`;
      if (!byInj.has(ik)) byInj.set(ik, { main: null, isRow: null });
      const slot = byInj.get(ik);
      if (r.compound === isCompoundName) slot.isRow = r;
      else if (getCompoundCfg(r.compound).role !== 'ignore' && (!targetName || r.compound === targetName || !slot.main)) slot.main = r;
    });
    modelRows = [];
    for (const sl of byInj.values()) {
      if (!sl.main) continue;
      const isA = sl.isRow ? toNum(sl.isRow.area) : NaN;
      modelRows.push({
        ...sl.main, isArea: isA, missingIs: !isFinite(isA) || isA <= 0,
        respVal: (isFinite(toNum(sl.main.area)) && isFinite(isA) && isA > 0) ? (toNum(sl.main.area) / isA) : NaN
      });
    }
  } else if (sumActive) {
    const byInj = new Map();
    modelRows.forEach(r => {
      const ik = `${r.file}::${normInjBaseName(r.name)}`;
      if (!byInj.has(ik)) byInj.set(ik, []);
      byInj.get(ik).push(r);
    });
    modelRows = [];
    for (const arr of byInj.values()) {
      const base = arr[0];
      let totalA = 0;
      const breakdown = arr.map(x => {
        const cfg = getCompoundCfg(x.compound);
        const rrf = isFinite(toNum(cfg.rrf)) && toNum(cfg.rrf) > 0 ? toNum(cfg.rrf) : 1.0;
        const adj = isFinite(toNum(x.area)) ? (toNum(x.area) / rrf) : NaN;
        if (isFinite(adj)) totalA += adj;
        return { compound: x.compound || x.name, area: toNum(x.area), rrf, adjArea: adj };
      });
      breakdown.forEach(b => { b.pctShare = (totalA > 0 && isFinite(b.adjArea)) ? (b.adjArea / totalA) * 100 : NaN; });
      modelRows.push({ ...base, area: totalA, peakBreakdown: breakdown });
    }
  }

  let mainPart = assemblePartition(modelRows);
  let analyteModels = [];
  if (isFdc) {
    const activeCmps = analyteNames.length >= 2 ? analyteNames : (p.analytes.length >= 2 ? p.analytes.map(a => a.name) : ['Zat Aktif 1', 'Zat Aktif 2']);
    if (!Array.isArray(p.analytes) || p.analytes.length !== activeCmps.length) {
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

  const hasBu = mainPart.groups.some(g => g.groupType === 'BU');
  const hasCu = mainPart.groups.some(g => g.groupType === 'CU');
  const isMixed = hasBu && hasCu;

  return {
    uksSets: mainPart.uksSets, stdSets: mainPart.stdSets, groups: mainPart.groups, sharedGroups: mainPart.groups,
    unassigned: mainPart.unassigned, isFdc, analyteModels, analyteNames,
    detectedCompounds, sumCompounds: sumCmps, effectivePeakMode, isActive, sumActive, isCompoundName,
    calibSuggestion, conflicts: [], hasBu, hasCu, isMixedBuCu: isMixed
  };
}

// ==================== EXACT USP <905> / FI VI <911> AV & BU ENGINE ====================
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
  const missingParams = [];
  if (!isFinite(A) || A <= 0) missingParams.push('Kadar Assay (A, %)');
  const validW = [];
  const rawUnits = rows.map((rw, idx) => {
    const g = toNum(rw.gross), t = toNum(rw.tare), netDirect = toNum(rw.net);
    const wi = cubu.wvUseTare ? ((isFinite(g) && isFinite(t) && g > t) ? (g - t) : NaN) : netDirect;
    if (isFinite(wi) && wi > 0) validW.push(wi);
    else missingParams.push(`Bobot Unit ${rw.unitNo || (idx + 1)}`);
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
    criteriaText: `AV ≤ ${fmt(avRes.L1, 1)} (M=${isFinite(avRes.M) ? fmt(avRes.M, 2) : '–'})`,
    pass: avRes.pass,
    kind: 'cu_av'
  }];
  const overallStatus = avRes.pass === false ? 'fail' : (avRes.pass === true ? 'pass' : 'incomplete');
  const grpObj = {
    group: { id: 'grp_wv', name: 'Weight Variation', origName: 'Weight Variation' },
    stdSt: null, groupMeta: {}, unitCells,
    pointResults: [{ point: { id: 'grp_wv::Utama', name: 'Utama' }, repResults: unitCells }],
    avRes, stats: avRes, du: NaN, avgWt: Wbar, L: NaN
  };
  return {
    analyteName: p.sampleName || 'Weight Variation',
    profile: p, cubuMode: 'CU', cuMethod: 'wv', quantMode: 'wv',
    pot: computeEffectivePotency(p), stdStatsMap: {}, uksStatsMap: {},
    Wbar, wvAssayPct: A, groupResults: [grpObj], avRes, buRes: null,
    criteriaRows, missingParams, overallStatus,
    overallMean: avRes.mean, overallSd: avRes.sd, overallRsd: avRes.rsd,
    allPass: avRes.pass !== false
  };
}

function computeVierordtResults(model, p, uksStatsMap) {
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') return solveWvStandalone(p, cubu);
  const v = p.vierordt || createDefaultVierordtConfig();
  const sx = v.stdX || {}, sy = v.stdY || {};
  const potX = computeEffectivePotency(sx);
  const potY = computeEffectivePotency(sy);
  const bLen = (isFinite(toNum(v.pathLength)) && toNum(v.pathLength) > 0) ? toNum(v.pathLength) : 1;
  const bl1 = isFinite(toNum(v.blank1)) ? toNum(v.blank1) : 0;
  const bl2 = isFinite(toNum(v.blank2)) ? toNum(v.blank2) : 0;

  const allStdRows = (model.stdSets || []).flatMap(s => s.stdRows || []);
  const sxNm = String(sx.name || '').trim().toLowerCase(), syNm = String(sy.name || '').trim().toLowerCase();
  const hasTok = (s, re, extra) => re.test(s) || (extra.length >= 2 && s.toLowerCase().includes(extra));
  const xRe = /\b(?:std|standard|baku)\s*x\b|\bx\b/i, yRe = /\b(?:std|standard|baku)\s*y\b|\by\b/i;
  const xRows = allStdRows.filter(r => { const t = `${r.name || ''} ${r.compound || ''}`.trim(); return hasTok(t, xRe, sxNm) && !hasTok(t, yRe, syNm); });
  const yRows = allStdRows.filter(r => { const t = `${r.name || ''} ${r.compound || ''}`.trim(); return hasTok(t, yRe, syNm) && !hasTok(t, xRe, sxNm); });
  const avgPair = (rows, fa1, fa2) => {
    const a1s = fin(rows.map(r => toNum(r.area))), a2s = fin(rows.map(r => toNum(r.area2)));
    return { a1: a1s.length ? mean(a1s) : toNum(fa1), a2: a2s.length ? mean(a2s) : toNum(fa2) };
  };
  const pxAbs = avgPair(xRows, sx.a1, sx.a2), pyAbs = avgPair(yRows, sy.a1, sy.a2);

  let aX1 = NaN, aX2 = NaN, aY1 = NaN, aY2 = NaN;
  const missingParams = [];
  if (v.absSource === 'manual_a1pct') {
    aX1 = toNum(v.ax1) / 10; aX2 = toNum(v.ax2) / 10;
    aY1 = toNum(v.ay1) / 10; aY2 = toNum(v.ay2) / 10;
    if (!isFinite(aX1) || !isFinite(aX2) || !isFinite(aY1) || !isFinite(aY2)) missingParams.push('Nilai A(1%, 1cm) untuk aX1, aX2, aY1, aY2');
  } else {
    const wsX = toNum(sx.ws), dsX = parseDilutionExpr(sx.ds).value;
    const wsY = toNum(sy.ws), dsY = parseDilutionExpr(sy.ds).value;
    if (!isFinite(wsX) || wsX <= 0 || !isFinite(dsX) || dsX <= 0 || !isFinite(potX.pEff)) missingParams.push('Parameter Standar X (Ws, Ds, Potensi)');
    if (!isFinite(wsY) || wsY <= 0 || !isFinite(dsY) || dsY <= 0 || !isFinite(potY.pEff)) missingParams.push('Parameter Standar Y (Ws, Ds, Potensi)');
    if (!isFinite(pxAbs.a1) || !isFinite(pxAbs.a2)) missingParams.push(`Absorbansi Standar X pada λ1 & λ2`);
    if (!isFinite(pyAbs.a1) || !isFinite(pyAbs.a2)) missingParams.push(`Absorbansi Standar Y pada λ1 & λ2`);
    if (isFinite(wsX) && wsX > 0 && isFinite(dsX) && dsX > 0 && isFinite(potX.pEff)) {
      const cxStd = (wsX / dsX) * (potX.pEff / 100) * potX.mrFactor;
      if (cxStd > 0 && isFinite(pxAbs.a1) && isFinite(pxAbs.a2)) { aX1 = (pxAbs.a1 - bl1) / (bLen * cxStd); aX2 = (pxAbs.a2 - bl2) / (bLen * cxStd); }
    }
    if (isFinite(wsY) && wsY > 0 && isFinite(dsY) && dsY > 0 && isFinite(potY.pEff)) {
      const cyStd = (wsY / dsY) * (potY.pEff / 100) * potY.mrFactor;
      if (cyStd > 0 && isFinite(pyAbs.a1) && isFinite(pyAbs.a2)) { aY1 = (pyAbs.a1 - bl1) / (bLen * cyStd); aY2 = (pyAbs.a2 - bl2) / (bLen * cyStd); }
    }
  }

  const subMode = v.subMode === 'q_abs' ? 'q_abs' : 'simultaneous';
  const det = (isFinite(aX1) && isFinite(aX2) && isFinite(aY1) && isFinite(aY2)) ? (aX2 * aY1 - aX1 * aY2) : NaN;
  const qX = (isFinite(aX1) && isFinite(aX2) && Math.abs(aX2) > 1e-12) ? (aX1 / aX2) : NaN;
  const qY = (isFinite(aY1) && isFinite(aY2) && Math.abs(aY2) > 1e-12) ? (aY1 / aY2) : NaN;
  const matrixValid = subMode === 'q_abs'
    ? (isFinite(qX) && isFinite(qY) && Math.abs(qX - qY) > 1e-6 && Math.abs(aX2) > 1e-12 && Math.abs(aY2) > 1e-12)
    : (isFinite(det) && Math.abs(det) > 1e-9);
  const vm = { subMode, lambda1: v.lambda1 || '243', lambda2: v.lambda2 || '222', bLen, bl1, bl2, aX1, aX2, aY1, aY2, qX, qY, det, matrixValid, pxAbs, pyAbs, absSource: v.absSource };

  const solveIdx = (idx) => {
    const sub = idx === 0 ? sx : sy;
    const pot = idx === 0 ? potX : potY;
    const L = toNum(sub.labelClaim || p.labelClaim);
    const duParsed = parseDilutionExpr(sub.duOverride || p.defaultDu);
    const du = duParsed.valid ? duParsed.value : NaN;
    const avgWt = toNum(sub.avgWt || cubu.buAvgWt);
    const compMissing = [...missingParams];
    if (!isFinite(L) || L <= 0) compMissing.push(`[${sub.name || (idx === 0 ? 'X' : 'Y')}] Klaim Label L`);
    if (!isFinite(du) || du <= 0) compMissing.push('Pengenceran Sampel Du');
    const hasAnyBuGrp = (model.groups || []).length
      ? (model.groups || []).some(g => (g.groupType || cubu.mode) === 'BU')
      : (cubu.mode === 'BU');
    if (hasAnyBuGrp && (!isFinite(avgWt) || avgWt <= 0)) compMissing.push('Avg. Wt Teoritis (mg)');

    const groupResults = (model.groups || []).map(g => {
      const gType = g.groupType || cubu.mode || 'BU';
      const gIsBu = gType === 'BU';
      const unitCells = [];
      (g.points || []).forEach(pt => {
        pt.reps.forEach((r, ri) => {
          const A1 = (toNum(r.area) - bl1) / bLen, A2 = (toNum(r.area2) - bl2) / bLen;
          let pctKadar = NaN, wu = NaN, gross = NaN, tare = NaN, calcConc = NaN;
          if (gIsBu) {
            const vw = getBuVialObj(r.rowKey);
            gross = toNum(vw.gross); tare = toNum(vw.tare);
            wu = cubu.buWeighMode === 'vial_tare' ? ((isFinite(gross) && isFinite(tare) && gross > tare) ? (gross - tare) : toNum(S.repWeights[r.rowKey])) : (isFinite(toNum(vw.wu)) ? toNum(vw.wu) : toNum(S.repWeights[r.rowKey]));
            if (!isFinite(wu) || wu <= 0) compMissing.push(`Wu ${r.posKey || r.name}`);
          }
          if (matrixValid && isFinite(A1) && isFinite(A2)) {
            if (subMode === 'q_abs' && Math.abs(A2) > 1e-12) {
              const qm = A1 / A2;
              calcConc = idx === 0 ? ((qm - qY) / (qX - qY)) * (A2 / aX2) : ((qm - qX) / (qY - qX)) * (A2 / aY2);
            } else if (subMode !== 'q_abs') {
              calcConc = idx === 0 ? (A2 * aY1 - A1 * aY2) / det : (A1 * aX2 - A2 * aX1) / det;
            }
          }
          if (isFinite(calcConc) && isFinite(du) && du > 0 && isFinite(L) && L > 0) {
            const mrM = v.absSource === 'manual_a1pct' ? pot.mrFactor : 1;
            if (gIsBu) {
              if (isFinite(wu) && wu > 0 && isFinite(avgWt) && avgWt > 0) {
                pctKadar = (calcConc * du / wu) * (avgWt / L) * mrM * 100;
              }
            } else {
              pctKadar = (calcConc * du / L) * mrM * 100;
            }
          }
          unitCells.push({ rep: r, unitNo: r.repNo || (ri + 1), posKey: r.posKey || r.repLabel || `Pos ${ri + 1}`, posMeta: r.posMeta || null, area: toNum(r.area), area2: toNum(r.area2), calcConc, gross, tare, wu, avgWt, du, L, pctKadar });
        });
      });
      const vals = fin(unitCells.map(c => c.pctKadar));
      const avRes = !gIsBu ? computeUsp905Av(vals, { T: toNum(cubu.cuTargetT) || 100, L1: toNum(cubu.cuL1) || 15, L2: toNum(cubu.cuL2) || 25 }) : null;
      const buRes = gIsBu ? evaluateBuAcceptance(vals, cubu.buCrit) : null;
      return {
        group: g, groupType: gType, stdSt: null, groupMeta: getEffectiveGroupMeta(g), unitCells,
        pointResults: [{ point: { id: `${g.id}::Utama`, name: 'Utama' }, repResults: unitCells }],
        avRes, buRes, du, avgWt, L
      };
    });

    const firstG = groupResults[0];
    const criteriaRows = [];
    const compTag = sub.name || `Komponen ${idx + 1}`;
    groupResults.forEach(gr => {
      const gIsBu = gr.groupType === 'BU';
      const gLabel = groupResults.length > 1 ? ` (${gr.group.name})` : '';
      if (gIsBu && gr.buRes) {
        gr.buRes.checks.forEach((ck, ci) => {
          criteriaRows.push({
            component: ci === 0 ? `${compTag} · BU${gLabel}` : '',
            componentGroup: `${compTag} · BU${gLabel}`,
            parameter: ck.parameter, resultText: ck.resultText, criteriaText: ck.criteriaText,
            pass: ck.pass, kind: ck.kind
          });
        });
      } else if (gr.avRes) {
        criteriaRows.push({
          component: `${compTag} · CU${gLabel}`,
          componentGroup: `${compTag} · CU${gLabel}`,
          parameter: `Acceptance Value (${gr.avRes.stage})`,
          resultText: isFinite(gr.avRes.avRounded) ? `AV = ${fmt(gr.avRes.avRounded, 1)} (X̄=${fmt(gr.avRes.mean, 2)}%, s=${fmt(gr.avRes.sd, 2)}%)` : '–',
          criteriaText: `AV ≤ ${fmt(gr.avRes.L1, 1)} (M=${isFinite(gr.avRes.M) ? fmt(gr.avRes.M, 2) : '–'})`,
          pass: gr.avRes.pass, kind: 'cu_av'
        });
      }
    });
    const anyFailV = criteriaRows.some(c => c.pass === false);
    const anyNullV = !criteriaRows.length || criteriaRows.some(c => c.pass === null);
    const gHasBu = groupResults.some(gr => gr.groupType === 'BU');
    const gHasCu = groupResults.some(gr => gr.groupType === 'CU');
    return {
      analyteName: compTag, profile: { ...sub, labelClaim: L }, quantMode: 'vierordt',
      cubuMode: firstG ? firstG.groupType : cubu.mode, cuMethod: cubu.cuMethod,
      hasBu: gHasBu, hasCu: gHasCu, isMixedBuCu: gHasBu && gHasCu,
      pot, stdStatsMap: {}, uksStatsMap, groupResults,
      avRes: firstG?.avRes || null, buRes: firstG?.buRes || null, criteriaRows,
      missingParams: [...new Set(compMissing)],
      overallStatus: anyFailV ? 'fail' : (anyNullV ? 'incomplete' : 'pass'),
      overallMean: firstG?.avRes?.mean ?? firstG?.buRes?.avg ?? NaN,
      overallSd: firstG?.avRes?.sd ?? firstG?.buRes?.sd ?? NaN,
      overallRsd: firstG?.avRes?.rsd ?? firstG?.buRes?.rsd ?? NaN,
      allPass: !anyFailV
    };
  };

  const analyteResults = [solveIdx(0), solveIdx(1)];
  const activeIdx = Math.min(S._activeP4AnalyteIdx || 0, analyteResults.length - 1);
  const primary = analyteResults[activeIdx] || analyteResults[0];
  const combinedCriteria = [...analyteResults[0].criteriaRows, ...analyteResults[1].criteriaRows];
  const allMissing = [...new Set(analyteResults.flatMap(a => a.missingParams))];
  const anyFail = combinedCriteria.some(c => c.pass === false);
  const anyNull = !combinedCriteria.length || combinedCriteria.some(c => c.pass === null);
  return {
    ...primary, analyteResults, isVierordt: true, isFdc: true, vierordtMatrix: vm, uksStatsMap,
    criteriaRows: combinedCriteria, missingParams: allMissing,
    overallStatus: anyFail ? 'fail' : (anyNull ? 'incomplete' : 'pass'),
    allPass: !anyFail
  };
}

function computeSingleAnalyteResult({ model, p, profile, part, uksStatsMap, quantMode, useIs, isCompoundName, sumActive }) {
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv' && !(part.groups || []).some(g => g.groupType === 'BU')) {
    return solveWvStandalone(p, cubu);
  }

  const srcObj = profile || p;
  const pot = computeEffectivePotency(srcObj);
  const missingParams = [];
  if (quantMode !== 'calib_linear' && (!isFinite(pot.pEff) || pot.pEff <= 0)) missingParams.push('Potensi Standar (%)');

  const stdStatsMap = {};
  (part.stdSets || []).forEach(s => {
    const st = computeStdStats(s, {
      useIs,
      fallbackWs: profile ? (profile.ws || profile.stdWs) : '',
      fallbackDs: (profile && profile.ds) ? profile.ds : p.defaultDs
    });
    stdStatsMap[s.id] = st;
    if (quantMode !== 'calib_linear') {
      if (!isFinite(st.ws) || st.ws <= 0) missingParams.push(`Ws ${s.name} (mg)`);
      if (!isFinite(st.ds) || st.ds <= 0) missingParams.push(`Ds ${s.name}`);
    }
  });

  let calibRes = null;
  if (quantMode === 'calib_linear' && part.stdSets[0]) {
    calibRes = computeLinearRegression((profile && profile.calib) || p.calib || createDefaultCalibConfig(), part.stdSets[0], pot, { useIs });
    if (!calibRes.valid) missingParams.push(calibRes.error || 'Kurva Kalibrasi Linear');
  }

  const duDefaultParsed = parseDilutionExpr((profile && (profile.duOverride || profile.du)) || p.defaultDu);
  const L_global = toNum((profile && profile.labelClaim) || p.labelClaim);
  const avgWtGlobal = toNum((profile && profile.avgWt) || cubu.buAvgWt);
  const T = toNum((profile && profile.cuTargetT) || cubu.cuTargetT) || 100.0;
  const L1 = toNum((profile && profile.cuL1) || cubu.cuL1) || 15.0;
  const L2 = toNum((profile && profile.cuL2) || cubu.cuL2) || 25.0;

  const hasAnyBuGrp = (part.groups || []).length
    ? (part.groups || []).some(g => (g.groupType || cubu.mode) === 'BU')
    : (cubu.mode === 'BU');
  const hasAnyCuGrp = (part.groups || []).length
    ? (part.groups || []).some(g => (g.groupType || cubu.mode) === 'CU')
    : (cubu.mode === 'CU');

  if (!isFinite(L_global) || L_global <= 0) missingParams.push('Klaim Label L (mg)');
  if (!duDefaultParsed.valid || duDefaultParsed.value <= 0) missingParams.push('Pengenceran Sampel Du');
  if (hasAnyBuGrp && (!isFinite(avgWtGlobal) || avgWtGlobal <= 0)) missingParams.push('Avg. Wt Teoritis (mg)');

  const groupResults = [];
  (part.groups || []).forEach(g => {
    const gType = g.groupType || cubu.mode || 'BU';
    const gIsBu = gType === 'BU';
    const stdSet = (part.stdSets || []).find(s => s.id === g.stdId) || part.stdSets[0];
    const stdSt = stdSet ? stdStatsMap[stdSet.id] : null;
    const gMeta = getEffectiveGroupMeta(g);
    const unitCells = [];
    let grDu = duDefaultParsed.valid ? duDefaultParsed.value : NaN;
    let grAvgWt = avgWtGlobal;
    let grL = (isFinite(toNum(gMeta.labelClaimOverride)) && toNum(gMeta.labelClaimOverride) > 0) ? toNum(gMeta.labelClaimOverride) : L_global;

    (g.points || []).forEach(pt => {
      const pp = getPointParamObj(pt.id);
      const duOv = parseDilutionExpr(pp.du);
      const du = duOv.valid ? duOv.value : (duDefaultParsed.valid ? duDefaultParsed.value : NaN);
      const L = (isFinite(toNum(gMeta.labelClaimOverride)) && toNum(gMeta.labelClaimOverride) > 0) ? toNum(gMeta.labelClaimOverride) : L_global;
      const avgWt = (isFinite(toNum(pp.avgWt)) && toNum(pp.avgWt) > 0) ? toNum(pp.avgWt) : avgWtGlobal;
      if (isFinite(du)) grDu = du;
      if (isFinite(avgWt)) grAvgWt = avgWt;
      if (isFinite(L)) grL = L;

      pt.reps.forEach((r, ri) => {
        const respVal = useIs ? toNum(r.respVal) : toNum(r.area);
        if (!isFinite(respVal) || respVal <= 0) missingParams.push(`Area ${r.posKey || r.name}`);
        let pctKadar = NaN;
        let calcConc = NaN;
        let wu = NaN, gross = NaN, tare = NaN;

        if (gIsBu) {
          const vw = getBuVialObj(r.rowKey);
          gross = toNum(vw.gross);
          tare = toNum(vw.tare);
          if (cubu.buWeighMode === 'vial_tare') {
            wu = (isFinite(gross) && isFinite(tare) && gross > tare) ? (gross - tare) : toNum(S.repWeights[r.rowKey]);
          } else {
            wu = isFinite(toNum(vw.wu)) ? toNum(vw.wu) : toNum(S.repWeights[r.rowKey]);
          }
          if (!isFinite(wu) || wu <= 0) missingParams.push(`Wu ${r.posKey || r.name}`);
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
          rep: r, name: r.name,
          unitNo: r.repNo || (ri + 1),
          posKey: r.posKey || r.repLabel || `Pos ${ri + 1}`,
          posMeta: r.posMeta || null,
          respVal, area: toNum(r.area), isArea: toNum(r.isArea), calcConc,
          gross, tare, wu, avgWt, du, L, pctKadar, peakBreakdown: r.peakBreakdown
        });
      });
    });

    const vals = fin(unitCells.map(c => c.pctKadar));
    const avRes = !gIsBu ? computeUsp905Av(vals, { T, L1, L2 }) : null;
    const buRes = gIsBu ? evaluateBuAcceptance(vals, cubu.buCrit) : null;
    groupResults.push({
      group: g, groupType: gType, stdSt, groupMeta: gMeta, unitCells,
      pointResults: [{ point: { id: `${g.id}::Utama`, name: 'Utama' }, repResults: unitCells }],
      avRes, buRes, du: grDu, avgWt: grAvgWt, L: grL
    });
  });

  const baseEval = evaluateAcceptanceCriteria({
    p, profile, model, stdSets: part.stdSets, uksSets: part.uksSets,
    stdStatsMap, uksStatsMap, groupResults: [], calibRes, quantMode
  });
  const criteriaRows = [...(baseEval.criteriaRows || [])];

  groupResults.forEach(gr => {
    const gIsBu = gr.groupType === 'BU';
    const gLabel = groupResults.length > 1 ? ` (${gr.group.name})` : '';
    const prefix = profile ? `${profile.name} · ` : '';
    if (gIsBu && gr.buRes) {
      gr.buRes.checks.forEach((ck, ci) => {
        criteriaRows.push({
          component: ci === 0 ? `${prefix}BU${gLabel}` : '',
          componentGroup: `${prefix}BU${gLabel}`,
          parameter: ck.parameter, resultText: ck.resultText, criteriaText: ck.criteriaText,
          pass: ck.pass, kind: ck.kind
        });
      });
    } else if (gr.avRes) {
      criteriaRows.push({
        component: `${prefix}CU${gLabel}`,
        componentGroup: `${prefix}CU${gLabel}`,
        parameter: `Acceptance Value (${gr.avRes.stage})`,
        resultText: isFinite(gr.avRes.avRounded) ? `AV = ${fmt(gr.avRes.avRounded, 1)} (X̄=${fmt(gr.avRes.mean, 2)}%, s=${fmt(gr.avRes.sd, 2)}%)` : '–',
        criteriaText: `AV ≤ ${fmt(gr.avRes.L1, 1)} (M=${isFinite(gr.avRes.M) ? fmt(gr.avRes.M, 2) : '–'})`,
        pass: gr.avRes.pass, kind: 'cu_av'
      });
    }
  });

  const primary = groupResults[0];
  const primaryVals = primary ? fin(primary.unitCells.map(c => c.pctKadar)) : [];
  const overallMean = primary ? (primary.avRes?.mean ?? primary.buRes?.avg ?? mean(primaryVals)) : NaN;
  const overallSd = primary ? (primary.avRes?.sd ?? primary.buRes?.sd ?? sdev(primaryVals)) : NaN;
  const overallRsd = primary ? (primary.avRes?.rsd ?? primary.buRes?.rsd ?? rsdPct(primaryVals)) : NaN;
  const anyFail = criteriaRows.some(c => c.pass === false);
  const anyNull = !criteriaRows.length || criteriaRows.some(c => c.pass === null);
  const overallStatus = anyFail ? 'fail' : (anyNull ? 'incomplete' : 'pass');

  return {
    analyteName: profile ? profile.name : (p.stdName || cubu.mode),
    profile: profile || p,
    cubuMode: primary ? primary.groupType : cubu.mode, cuMethod: cubu.cuMethod,
    hasBu: hasAnyBuGrp, hasCu: hasAnyCuGrp, isMixedBuCu: hasAnyBuGrp && hasAnyCuGrp,
    quantMode, useIs, sumActive, isCompoundName,
    pot, stdStatsMap, uksStatsMap, calibResult: calibRes,
    groupResults,
    avRes: primary ? primary.avRes : null,
    buRes: primary ? primary.buRes : null,
    criteriaRows, missingParams: [...new Set(missingParams)], overallStatus,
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

  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv' && !(model.groups || []).some(g => g.groupType === 'BU')) {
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
    const combinedCriteria = [];
    const uksDone = new Set();
    analyteResults.forEach(ar => {
      ar.criteriaRows.forEach(cr => {
        if (cr.kind && cr.kind.startsWith('uks_')) {
          const ukKey = `${cr.uksId || ''}::${cr.parameter}`;
          if (uksDone.has(ukKey)) return;
          uksDone.add(ukKey);
        }
        combinedCriteria.push(cr);
      });
    });
    const allMissing = [...new Set(analyteResults.flatMap(ar => ar.missingParams || []))];
    const anyFail = combinedCriteria.some(c => c.pass === false);
    const anyNull = !combinedCriteria.length || combinedCriteria.some(c => c.pass === null);
    const overallStatus = anyFail ? 'fail' : (anyNull ? 'incomplete' : 'pass');
    const primary = analyteResults[S._activeP4AnalyteIdx || 0] || analyteResults[0];
    return { ...primary, analyteResults, isFdc: true, uksStatsMap, criteriaRows: combinedCriteria, missingParams: allMissing, overallStatus, allPass: !anyFail };
  }
  const single = computeSingleAnalyteResult({
    model, p, profile: null, part: model, uksStatsMap,
    quantMode: p.quantMode === 'calib_linear' ? 'calib_linear' : 'external_std',
    useIs: model.isActive, isCompoundName: model.isCompoundName, sumActive: model.sumActive
  });
  return { ...single, analyteResults: [single], isFdc: false, uksStatsMap };
}

// ==================== STEP 1 & STEP 2 UI (MENGIKUTI ASSAY STUDIO v1.5.0) ====================
function renderScenarioBarStep1() {
  const barBox = $('#scenarioBarStep1');
  const slotBox = $('#vierordtUploadSlotBar');
  if (!barBox) return;
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const activeScId = p.quantMode === 'vierordt' ? 'vierordt' : (p.quantMode === 'calib_linear' ? 'calib' : (p.peakMode !== 'auto' ? p.peakMode : (p.scenarioHint || 'auto')));
  const scList = [
    { id: 'auto', label: 'Otomatis', hint: 'Deteksi otomatis dari file injeksi' },
    { id: 'single', label: 'Standar Eksternal', hint: '1-titik standar eksternal (Ws/Ds)' },
    { id: 'fdc', label: 'FDC / Multi-Analit', hint: '2+ zat aktif dalam 1 sediaan' },
    { id: 'sum_peaks', label: 'Gabung Puncak', hint: 'Isomer / Epimer / penjumlahan puncak' },
    { id: 'calib', label: 'Kurva Kalibrasi', hint: 'Regresi linear multi-titik (y = ax + b)' },
    { id: 'is', label: 'Internal Std (IS)', hint: 'Koreksi rasio area analit / Baku Dalam' },
    { id: 'vierordt', label: 'UV-Vis 2λ (Vierordt)', hint: '2 komponen simultan / Q-Absorbance' }
  ];
  const activeMeta = scList.find(x => x.id === activeScId) || scList[0];

  barBox.innerHTML = '';
  barBox.append(
    h('div', { class: 'scenario-bar' },
      h('div', { style: 'width:100%;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:8px;border-bottom:1px dashed var(--line)' },
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
          h('strong', { style: 'font-size:12px' }, 'Mode Modul Uniformity:'),
          h('div', { class: 'cubu-seg' },
            h('button', { type: 'button', class: cubu.mode === 'BU' ? 'on' : '', onclick: () => { cubu.mode = 'BU'; cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Blend Uniformity (BU · Mixer 3×3)'),
            h('button', { type: 'button', class: cubu.mode === 'CU' ? 'on' : '', onclick: () => { cubu.mode = 'CU'; rebuild(); } }, 'Content Uniformity (CU · USP <905>)')
          )
        ),
        cubu.mode === 'CU' ? h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('div', { class: 'cubu-seg' },
            h('button', { type: 'button', class: cubu.cuMethod === 'cu_assay' ? 'on' : '', onclick: () => { cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'CU Instrumen (10/30 Unit)'),
            h('button', { type: 'button', class: cubu.cuMethod === 'wv' ? 'on' : '', onclick: () => { cubu.cuMethod = 'wv'; rebuild(); } }, 'Weight Variation (WV)')
          ),
          cubu.cuMethod === 'wv' ? h('button', { type: 'button', class: 'btn primary small', onclick: () => go(3) }, 'Isi Bobot WV Langsung →') : null
        ) : h('span', { class: 'small muted' }, 'File/baris BU dan CU yang diunggah bersamaan otomatis dipisahkan menjadi kelompok BU & CU tersendiri.')
      ),
      cubu.cuMethod !== 'wv' ? h('div', { style: 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap' },
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
          h('span', { style: 'font-size:12px;font-weight:700;color:var(--fg)' }, 'Skenario Metode:'),
          h('span', { class: 'small muted' }, activeMeta.hint)
        ),
        h('div', { class: 'scenario-pills' },
          scList.map(sc => h('button', {
            type: 'button',
            class: 'scenario-pill' + (activeScId === sc.id ? ' active' : ''),
            title: sc.hint,
            onclick: () => {
              p.scenarioHint = sc.id;
              if (sc.id === 'vierordt') { p.quantMode = 'vierordt'; p.peakMode = 'auto'; p.instrument = 'Spektrofotometer UV-Vis'; }
              else if (sc.id === 'calib') { p.quantMode = 'calib_linear'; p.peakMode = 'auto'; }
              else if (['fdc', 'sum_peaks', 'is', 'single'].includes(sc.id)) { p.quantMode = 'external_std'; p.peakMode = sc.id; }
              else { p.quantMode = 'external_std'; p.peakMode = 'auto'; }
              rebuild();
            }
          }, sc.label))
        )
      ) : h('div', { class: 'small muted' }, 'Mode Weight Variation (WV) menghitung Acceptance Value USP <905> langsung dari bobot satuan & % Assay tanpa kromatogram.')
    )
  );
  if (slotBox) {
    slotBox.innerHTML = '';
    if (p.quantMode === 'vierordt' && cubu.cuMethod !== 'wv') {
      const v = p.vierordt || (p.vierordt = createDefaultVierordtConfig());
      const fi1 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, hidden: true, onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l1'; }); if (fs.length) await addUploadedFiles(fs); } });
      const fi2 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, hidden: true, onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l2'; }); if (fs.length) await addUploadedFiles(fs); } });
      slotBox.append(h('div', { class: 'scenario-bar', style: 'background:var(--accent-soft);border-color:var(--accent-line)' },
        h('div', { style: 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px' },
          h('strong', { style: 'font-size:12px' }, 'Slot File UV-Vis 2 Panjang Gelombang (Vierordt / Q-Abs)'),
          h('span', { class: 'small muted' }, 'Unggah 1 file 2 kolom atau 2 file terpisah λ1 & λ2:')
        ),
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
          h('label', { style: 'display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:600' }, 'λ1 (nm):',
            h('input', { value: v.lambda1 || '243', style: 'width:64px;padding:4px 7px;font-size:12px', oninput: e => { v.lambda1 = e.target.value; } })
          ),
          h('label', { style: 'display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:600' }, 'λ2 (nm):',
            h('input', { value: v.lambda2 || '222', style: 'width:64px;padding:4px 7px;font-size:12px', oninput: e => { v.lambda2 = e.target.value; } })
          ),
          fi1, fi2,
          h('button', { type: 'button', class: 'btn small', onclick: () => fi1.click() }, `Unggah λ1 (${v.lambda1 || '243'} nm)`),
          h('button', { type: 'button', class: 'btn small', onclick: () => fi2.click() }, `Unggah λ2 (${v.lambda2 || '222'} nm)`)
        )
      ));
    }
  }
}

function openEmptyStructureModal() {
  const root = $('#resModalRoot');
  const cubu = ensureCubuCfg(S.params || createBlankParams());
  let preset = cubu.mode === 'BU' ? 'bu_awal_akhir' : (cubu.cuMethod === 'wv' ? 'wv_10' : 'cu_core_10');
  let stdCount = 5;

  const presets = [
    { id: 'bu_awal', label: 'BU · Mixing Awal (10 Posisi Bin Blender)', mode: 'BU', cuM: 'cu_assay' },
    { id: 'bu_awal_akhir', label: 'BU · Mixing Awal + Mixing Akhir (2 × 10 Posisi)', mode: 'BU', cuM: 'cu_assay' },
    { id: 'cu_core_10', label: 'CU · Sampel Core — Tahap 1 (10 Unit)', mode: 'CU', cuM: 'cu_assay' },
    { id: 'cu_core_coat', label: 'CU · Sampel Core + Coat (2 × 10 Unit)', mode: 'CU', cuM: 'cu_assay' },
    { id: 'cu_core_30', label: 'CU · Tahap 2 Lengkap (30 Unit)', mode: 'CU', cuM: 'cu_assay' },
    { id: 'wv_10', label: 'CU · Weight Variation (WV) Tahap 1 (10 Unit)', mode: 'CU', cuM: 'wv' },
    { id: 'wv_30', label: 'CU · Weight Variation (WV) Tahap 2 (30 Unit)', mode: 'CU', cuM: 'wv' }
  ];

  const renderM = () => {
    const selMeta = presets.find(x => x.id === preset) || presets[0];
    const isWvP = selMeta.cuM === 'wv';
    const content = h('div', { class: 'udt-modal-backdrop', onclick: e => { if (e.target === content) { if (root) root.innerHTML = ''; else content.remove(); } } },
      h('div', { class: 'udt-modal', style: 'max-width:540px', onclick: e => e.stopPropagation() },
        h('div', { class: 'udt-modal-head' },
          h('div', null,
            h('h3', null, 'Buat Kerangka Tabel Kosong BU dan CU'),
            h('p', null, 'Seluruh nilai Area dan Bobot dibiarkan kosong (tanpa data dummy) untuk diisi sesuai hasil nyata.')
          ),
          h('button', { type: 'button', class: 'btn small', onclick: () => { if (root) root.innerHTML = ''; else content.remove(); } }, 'Tutup')
        ),
        h('div', { class: 'udt-modal-body' },
          h('label', { class: 'f' }, 'Preset Kerangka BU atau CU',
            h('select', { onchange: e => { preset = e.target.value; renderM(); } },
              presets.map(pr => h('option', { value: pr.id, selected: preset === pr.id }, pr.label))
            )
          ),
          !isWvP ? h('label', { class: 'f' }, 'Jumlah Injeksi Standar',
            h('input', { type: 'number', min: '1', max: '12', value: String(stdCount), oninput: e => { stdCount = Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 5)); } })
          ) : h('div', { class: 'banner info', style: 'margin:0' }, 'Mode Weight Variation tidak memerlukan injeksi Standar — langsung isi bobot unit di Langkah 3.')
        ),
        h('div', { class: 'udt-modal-foot' },
          h('span', { class: 'small muted' }, isWvP ? 'Langsung buka input bobot di Langkah 3' : 'Kerangka kosong siap dilengkapi di Langkah 2 & 3'),
          h('button', {
            type: 'button', class: 'btn primary',
            onclick: () => {
              cubu.mode = selMeta.mode;
              cubu.cuMethod = selMeta.cuM;
              if (selMeta.id === 'wv_30') cubu.wvStage = '30';
              else if (selMeta.id === 'wv_10') cubu.wvStage = '10';
              ensureCubuCfg(S.params);
              if (root) root.innerHTML = '';
              else content.remove();

              if (isWvP) {
                S.manualStdRows = [];
                S.customGroups = [];
                rebuild();
                go(3);
                return;
              }
              S.manualStdRows = Array.from({ length: stdCount }, (_, i) => ({
                rowKey: `manual_std_${Date.now()}_${i + 1}`,
                name: `Standar ${i + 1}`,
                rt: NaN, area: NaN, tail: NaN, plates: NaN
              }));
              const mkBu = (gName, nPos) => ({
                id: 'mgrp_' + Math.random().toString(36).slice(2, 8),
                name: gName,
                points: [{ name: 'Utama', nReps: nPos }]
              });
              const mkCu = (gName, nUnit) => ({
                id: 'mgrp_' + Math.random().toString(36).slice(2, 8),
                name: gName,
                points: [{ name: 'Utama', nReps: nUnit }]
              });
              S.customGroups = [];
              if (preset === 'bu_awal') S.customGroups.push(mkBu('Mixing Awal', 10));
              else if (preset === 'bu_awal_akhir') S.customGroups.push(mkBu('Mixing Awal', 10), mkBu('Mixing Akhir', 10));
              else if (preset === 'cu_core_coat') S.customGroups.push(mkCu('Sampel Core', 10), mkCu('Sampel Coat', 10));
              else if (preset === 'cu_core_30') S.customGroups.push(mkCu('Sampel Core', 30));
              else S.customGroups.push(mkCu('Sampel Core', 10));

              rebuild();
              go(2, { skipResolver: true });
            }
          }, isWvP ? 'Buat Tabel WV & Isi Bobot →' : 'Buat Kerangka & Buka Verifikasi')
        )
      )
    );
    if (root) { root.innerHTML = ''; root.append(content); }
    else document.body.append(content);
  };
  renderM();
}

async function addManualSampleGroup() {
  const cubu = ensureCubuCfg(S.params || createBlankParams());
  const isBu = cubu.mode === 'BU';
  const defName = isBu ? 'Mixing Akhir' : 'Sampel Coat';
  const name = await askPrompt(
    isBu ? 'Masukkan nama Tahap Mixing / Kelompok BU baru (mis. Mixing Awal, Mixing Akhir):' : 'Masukkan nama Kelompok Unit CU baru (mis. Sampel Core, Sampel Coat):',
    { title: 'Tambah Kelompok Sampel', defaultValue: defName, confirmLabel: 'Tambahkan' }
  );
  if (!name || !name.trim()) return;
  const cleanName = name.trim();
  const nReps = 10;
  S.customGroups = S.customGroups || [];
  S.customGroups.push({
    id: 'mgrp_' + Date.now().toString(36),
    name: cleanName,
    points: [{ name: 'Utama', nReps }]
  });
  rebuild();
}

async function addCubuManualUks(uksSet) {
  if (uksSet) { addManualUksInjection(uksSet); return; }
  const asked = await askPrompt('Nama senyawa pada larutan UKS (kosongkan jika umum):', {
    title: 'Tambah Larutan UKS (SST)', defaultValue: '', confirmLabel: 'Tambahkan'
  });
  if (asked === null) return;
  S.manualUksRows = S.manualUksRows || [];
  const nextIdx = S.manualUksRows.length + 1;
  S.manualUksRows.push({
    rowKey: `manual_uks_${Date.now()}_${nextIdx}`,
    name: `UKS ${nextIdx}`,
    compound: asked.trim() || 'UKS Manual',
    rt: NaN, area: NaN, tail: NaN, res: NaN, pv: NaN, plates: NaN
  });
  rebuild();
}

function renderCheck() {
  const box = $('#p2body');
  if (!box) return;
  box.innerHTML = '';
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  if (cubu.mode === 'CU' && cubu.cuMethod === 'wv') {
    box.append(h('div', { class: 'card', style: 'text-align:center;padding:28px 20px' },
      h('span', { class: 'badge ok' }, 'WEIGHT VARIATION (WV) STANDALONE'),
      h('h3', { style: 'margin:10px 0 6px' }, 'Mode WV Tidak Memerlukan Kromatogram Instrumen'),
      h('p', { class: 'muted small', style: 'max-width:480px;margin:0 auto 14px' }, 'Langsung lanjut ke Langkah 3 untuk mengisi bobot satuan (10 atau 30 unit) dan % Assay (A) untuk menghitung Nilai Acceptance Value USP <905>.'),
      h('div', { class: 'row', style: 'justify-content:center;gap:8px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'btn small', onclick: () => { cubu.mode = 'BU'; cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Ganti ke Blend Uniformity (BU)'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Ganti ke CU Instrumen'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => go(3) }, 'Lanjut ke Input Bobot WV →')
      )
    ));
    return;
  }

  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const isBu = cubu.mode === 'BU';
  const isCalib = p.quantMode === 'calib_linear';
  const isVierordt = p.quantMode === 'vierordt';
  const isIs = Boolean(model.isActive);
  const useIs = isIs;
  const isSum = Boolean(model.sumActive);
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
      h('h3', { style: 'margin-top:0' }, `Belum Ada Data Injeksi ${cubu.mode} Terbaca`),
      h('p', { class: 'muted small' }, 'Silakan unggah berkas hasil instrumen (PDF/CSV/TXT), tempel teks tabel, atau buat kerangka tabel kosong pada Langkah 1.'),
      h('div', { class: 'row', style: 'justify-content:center;gap:8px' },
        h('button', { type: 'button', class: 'btn primary small', onclick: () => go(1) }, '← Kembali ke Unggah Data'),
        h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Buat Kerangka Kosong'),
        isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualVierordtRow() }, '+ Tambah Baris 2λ') : null
      )
    ));
    return;
  }

  if (S.aiAutoResolvedBanner) {
    box.append(h('div', { class: 'banner ok', style: 'display:flex;justify-content:space-between;align-items:center;gap:10px' },
      h('span', null, h('b', null, '✨ Dirapikan Otomatis oleh AI Gemini: '), S.aiAutoResolvedBanner),
      h('button', { type: 'button', class: 'btn small', onclick: () => { S.aiAutoResolvedBanner = ''; renderCheck(); } }, 'Tutup')
    ));
  }

  if (model.calibSuggestion && p.quantMode !== 'calib_linear') {
    box.append(h('div', { class: 'banner', style: 'background:var(--accent-soft);border-color:var(--accent-line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap' },
      h('div', null,
        h('b', null, 'Terdeteksi Pola Kurva Kalibrasi Multi-Titik: '),
        `${model.calibSuggestion.levelCount} level standar dengan area bervariasi (${fmt(model.calibSuggestion.ratio, 1)}×). Aktifkan mode kurva kalibrasi linear?`
      ),
      h('button', { type: 'button', class: 'btn primary small', onclick: () => { p.quantMode = 'calib_linear'; p.scenarioHint = 'calib'; rebuild(); } }, 'Aktifkan Kurva Kalibrasi (y = ax + b)')
    ));
  }

  // Ringkasan Kesiapan Data (.checks) — identik Assay v1.5.0
  const rsdLim = toNum(p.critRsdMax) || 2.0;
  const checks = [];
  if (model.uksSets && model.uksSets.length) {
    model.uksSets.forEach(u => {
      const ust = computeUksStats(u);
      const det = [`${ust.n} injeksi`];
      if (isFinite(ust.meanTail)) det.push(`TF = ${fmt(ust.meanTail, 2)}`);
      if (isFinite(ust.meanRes)) det.push(`Rs = ${fmt(ust.meanRes, 1)}`);
      if (isFinite(ust.meanPv)) det.push(`p/v = ${fmt(ust.meanPv, 1)}`);
      if (isFinite(ust.meanPlates)) det.push(`N = ${fmt(ust.meanPlates, 0)}`);
      checks.push({ lvl: 'ok', msg: `${u.name}: ${det.join(' · ')}` });
    });
  }
  if (!viewStdSets.length) {
    if (isVierordt) checks.push({ lvl: 'ok', msg: 'Mode UV-Vis 2λ (Vierordt): Standar murni X/Y atau A(1%, 1cm) dapat diisi pada Langkah 3.' });
    else checks.push({ lvl: 'err', msg: 'Larutan Standar belum terdeteksi. Petakan baris standar atau tambahkan baris standar.' });
  } else {
    viewStdSets.forEach(s => {
      const st = computeStdStats(s, { useIs });
      if (isCalib) {
        const lvCount = syncCalibLevelsFromStdRows(p.calib, s, isIs).length;
        checks.push({ lvl: lvCount >= 2 && st.n >= 2 ? 'ok' : 'warn', msg: `${s.name}: ${st.n} injeksi · ${lvCount} level kurva kalibrasi` });
      } else {
        const rsdOk = isFinite(st.rsdArea) && st.rsdArea <= rsdLim;
        const nOk = st.n >= 5;
        const lvl = !st.n ? 'err' : (!rsdOk ? 'err' : (!nOk ? 'warn' : 'ok'));
        const det = [
          `${st.n} injeksi terisi`,
          isFinite(st.meanArea) ? `${isIs ? 'Mean Rasio' : 'Mean'} = ${fmt(st.meanArea, 4)}` : 'Mean = –',
          isFinite(st.rsdArea) ? `%RSD = ${fmt(st.rsdArea, 2)}% (≤ ${fmt(rsdLim, 1)}%)` : '%RSD = –'
        ];
        if (isFinite(st.meanTail)) det.push(`TF = ${fmt(st.meanTail, 2)}`);
        if (isFinite(st.meanPlates)) det.push(`N = ${fmt(st.meanPlates, 0)}`);
        checks.push({ lvl, msg: `${s.name}: ${det.join(' · ')}` });
      }
    });
  }
  if (!viewGroups.length) {
    checks.push({ lvl: 'err', msg: `Belum ada kelompok ${isBu ? 'Mixing BU' : 'Unit CU'} yang terpetakan.` });
  } else {
    viewGroups.forEach(g => {
      const gIsBu = (g.groupType || cubu.mode) === 'BU';
      const reps = (g.points || []).flatMap(pt => pt.reps);
      const filled = reps.filter(r => isFinite(toNum(r.area))).length;
      const lvl = filled === reps.length && reps.length > 0 ? 'ok' : (filled > 0 ? 'warn' : 'err');
      checks.push({ lvl, msg: `[${gIsBu ? 'BU' : 'CU'}] ${g.name}: ${filled}/${reps.length} ${gIsBu ? 'posisi mixer' : 'unit'} terisi` });
    });
  }
  if (model.unassigned.length) {
    checks.push({ lvl: 'warn', msg: `${model.unassigned.length} baris injeksi belum terpetakan (periksa kotak paling bawah atau klik Kamus & AI).` });
  }

  const buGrpCnt = viewGroups.filter(g => (g.groupType || cubu.mode) === 'BU').length;
  const cuGrpCnt = viewGroups.filter(g => (g.groupType || cubu.mode) === 'CU').length;
  const grpSummaryBadge = (buGrpCnt > 0 && cuGrpCnt > 0)
    ? `${viewStdSets.length} Standar · ${buGrpCnt} BU · ${cuGrpCnt} CU`
    : `${viewStdSets.length} Standar · ${viewGroups.length} Kelompok`;

  box.append(
    h('div', { class: 'cubu-mode-banner' },
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
        h('div', { class: 'cubu-seg' },
          h('button', { type: 'button', class: isBu ? 'on' : '', onclick: () => { cubu.mode = 'BU'; cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Blend Uniformity (BU)'),
          h('button', { type: 'button', class: !isBu ? 'on' : '', onclick: () => { cubu.mode = 'CU'; cubu.cuMethod = 'cu_assay'; rebuild(); } }, 'Content Uniformity (CU)')
        ),
        h('span', { class: 'badge ' + (buGrpCnt && cuGrpCnt ? 'ok' : 'info') + ' small' }, grpSummaryBadge)
      ),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Kerangka Kosong'),
        h('button', { type: 'button', class: 'btn primary small', onclick: () => go(3) }, 'Lanjut Parameter →')
      )
    ),
    h('div', { class: 'card' },
      h('div', { class: 'mhead' },
        h('h2', { style: 'margin:0' }, 'Ringkasan Kesiapan Data'),
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          (() => {
            const delCnt = Object.values(S.rowEdits || {}).filter(e => e && e._deleted).length;
            return delCnt > 0 ? h('button', { type: 'button', class: 'btn small', onclick: () => restoreDeletedRows() }, `↺ Pulihkan (${delCnt})`) : null;
          })(),
          isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualVierordtRow() }, '+ Tambah Baris 2λ') : null,
          !isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addCubuManualUks(null) }, '+ Tambah UKS (SST)') : null,
          h('span', { class: 'badge ' + (checks.some(c => c.lvl === 'err') ? 'err' : (checks.some(c => c.lvl === 'warn') ? 'warn' : 'ok')) },
            checks.some(c => c.lvl === 'err') ? 'Perlu Dilengkapi' : (checks.some(c => c.lvl === 'warn') ? 'Periksa Catatan' : 'Siap Lanjut Parameter'))
        )
      ),
      h('ul', { class: 'checks' },
        checks.map(c => h('li', null,
          h('span', { class: 'ic ' + c.lvl }, c.lvl === 'ok' ? '✓' : (c.lvl === 'warn' ? '!' : '✕')),
          h('span', null, c.msg)
        ))
      )
    )
  );

  // Panel Pemetaan Senyawa & Peran Puncak (FDC / Sum Peaks / IS)
  const cmps = model.detectedCompounds || [];
  if (cmps.length >= 2 || (p.peakMode && p.peakMode !== 'auto')) {
    const analyteOpts = cmps.filter(c => getCompoundCfg(c).role === 'analyte');
    const missingIsRows = [...viewStdSets.flatMap(s => s.stdRows || []), ...viewGroups.flatMap(g => g.points.flatMap(pt => pt.reps || []))].filter(r => r.missingIs);
    const mapTbody = h('tbody', null, cmps.map(cmp => {
      const cfg = getCompoundCfg(cmp);
      const roleSel = h('select', {
        style: 'width:190px;padding:4px 8px;font-size:12px',
        onchange: e => {
          cfg.role = e.target.value;
          cfg._userSet = true;
          if (cfg.role === 'is') p.isCompoundName = cmp;
          if (cfg.role === 'sum' && (!cfg.sumInto || cfg.sumInto === cmp)) {
            cfg.sumInto = cmps.find(c => c !== cmp && getCompoundCfg(c).role === 'analyte') || cmps[0];
          }
          rebuild();
        }
      },
        h('option', { value: 'analyte', selected: cfg.role === 'analyte' }, 'Analit Utama'),
        h('option', { value: 'sum', selected: cfg.role === 'sum' }, 'Gabung ke Analit (Isomer)'),
        h('option', { value: 'is', selected: cfg.role === 'is' }, 'Internal Standard (IS)'),
        h('option', { value: 'ignore', selected: cfg.role === 'ignore' }, 'Abaikan Puncak')
      );
      let extraCell = h('span', { class: 'small muted' }, 'Dihitung independen');
      if (cfg.role === 'is') extraCell = h('span', { class: 'badge ref small' }, 'Baku Dalam aktif (Rasio A/IS)');
      else if (cfg.role === 'ignore') extraCell = h('span', { class: 'small muted' }, 'Tidak dihitung');
      else if (cfg.role === 'sum') {
        const targets = analyteOpts.length ? analyteOpts : cmps.filter(x => x !== cmp);
        extraCell = h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('select', { style: 'width:150px;padding:4px 7px;font-size:12px', onchange: e => { cfg.sumInto = e.target.value; cfg._userSet = true; rebuild(); } },
            targets.map(t => h('option', { value: t, selected: (cfg.sumInto || targets[0]) === t }, `→ ${t}`))
          ),
          h('label', { style: 'display:inline-flex;align-items:center;gap:4px;font-size:11.5px;margin:0' }, 'RRF:',
            h('input', { type: 'text', inputmode: 'decimal', value: cfg.rrf ?? '1.0', style: 'width:60px;padding:4px 6px;font-size:12px', onchange: e => { cfg.rrf = e.target.value; cfg._userSet = true; rebuild(); } })
          )
        );
      }
      return h('tr', null, h('td', { class: 'lft', style: 'font-weight:700' }, cmp), h('td', { class: 'lft' }, roleSel), h('td', { class: 'lft' }, extraCell));
    }));

    box.append(h('div', { class: 'card review-card is-std' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:8px' },
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('h2', { style: 'margin:0' }, 'Pemetaan Senyawa & Peran Puncak'),
          h('span', { class: 'badge info small' }, `${cmps.length} senyawa non-UKS`)
        ),
        h('div', { class: 'scenario-pills' },
          [{ id: 'auto', t: 'Otomatis' }, { id: 'fdc', t: 'FDC (Multi-Analit)' }, { id: 'sum_peaks', t: 'Gabung Puncak' }, { id: 'is', t: 'Internal Std (IS)' }].map(pm => h('button', {
            type: 'button', class: 'scenario-pill' + ((p.peakMode || 'auto') === pm.id ? ' active' : ''),
            onclick: () => { p.peakMode = pm.id; Object.values(p.compoundConfig || {}).forEach(c => { if (c) delete c._userSet; }); rebuild(); }
          }, pm.t))
        )
      ),
      cmps.length > 0 ? h('div', { class: 'tblwrap', style: 'margin:0 0 8px' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Nama Senyawa / Puncak'), h('th', { class: 'lft' }, 'Peran'), h('th', { class: 'lft' }, 'Target / Pengaturan RRF'))),
          mapTbody
        )
      ) : h('p', { class: 'small muted', style: 'margin:0 0 6px' }, 'Unggah file dengan kolom Nama Senyawa / Peak Name untuk memetakan peran setiap puncak.'),
      isSum ? h('label', { class: 'checkline', style: 'margin-top:6px' },
        h('input', { type: 'checkbox', checked: Boolean(p.showIsomerRatio), onchange: e => { p.showIsomerRatio = e.target.checked; rebuild(); } }),
        'Tampilkan kolom proporsi %Isomer / %Epimer di hasil & laporan'
      ) : null,
      missingIsRows.length ? h('div', { class: 'banner err', style: 'margin-top:8px' }, `${missingIsRows.length} injeksi tidak memiliki puncak Internal Standard ("${model.isCompoundName}").`) : null
    ));
  }

  if (hasFdcTabs) {
    box.append(h('div', { class: 'subtab-bar', style: 'margin:4px 0 10px' },
      model.analyteModels.map((am, idx) => h('button', {
        type: 'button', class: 'subtab-pill' + (activeIdx === idx ? ' active' : ''),
        onclick: () => { S._activeAnalyteIdx = idx; renderCheck(); }
      }, `Analit ${idx + 1}: ${am.profile.name}`))
    ));
  }

  // Kartu UKS (*UKS SST)
  (model.uksSets || []).forEach(u => {
    const ust = computeUksStats(u);
    const pdfBtns = pdfBtnsFor(u.sourceFiles);
    box.append(h('div', { class: 'card review-card is-uks' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('span', { class: 'badge ref small' }, '*UKS (SST)'),
          h('h2', { style: 'margin:0' }, u.name),
          ...pdfBtns
        ),
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
          h('span', { class: 'small muted' }, [
            `${ust.n} inj`,
            isFinite(ust.meanTail) ? `TF ${fmt(ust.meanTail, 2)}` : '',
            isFinite(ust.meanRes) ? `Rs ${fmt(ust.meanRes, 1)}` : '',
            isFinite(ust.meanPv) ? `p/v ${fmt(ust.meanPv, 1)}` : '',
            isFinite(ust.meanPlates) ? `N ${fmt(ust.meanPlates, 0)}` : ''
          ].filter(Boolean).join(' · ')),
          h('button', { type: 'button', class: 'btn small', onclick: () => addCubuManualUks(u) }, '+ Injeksi UKS')
        )
      ),
      h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null,
            h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'lft' }, 'Nama Injeksi'),
            h('th', null, 'RT'), h('th', null, 'Area'), h('th', null, 'Tailing'),
            h('th', null, 'Res (Rs)'), h('th', null, 'p/v'), h('th', null, 'Plates (N)'), h('th', { class: 'ctr' }, 'Aksi')
          )),
          h('tbody', null, u.rows.map((r, i) => {
            const numIn = (fld, ph) => h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num', placeholder: ph,
              value: isFinite(toNum(r[fld])) ? String(r[fld]) : '',
              oninput: e => { updateRowEdit(r.rowKey, fld, toNum(e.target.value)); }
            }));
            return h('tr', null,
              h('td', { class: 'ctr', style: 'font-weight:600' }, String(i + 1)),
              h('td', { class: 'lft' }, h('input', { type: 'text', class: 'txt-in', value: r.name || '', onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); } })),
              numIn('rt', '–'), numIn('area', 'Area'), numIn('tail', 'TF'), numIn('res', 'Rs'), numIn('pv', 'p/v'), numIn('plates', 'N'),
              h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'file-del-btn', title: 'Hapus baris', onclick: () => removeRowByKey(r.rowKey) }, '×'))
            );
          }))
        )
      )
    ));
  });

  // Kartu Larutan Standar (*STANDAR) lengkap dengan 5-KPI strip & Bracketing
  if (!viewStdSets.length && !isVierordt) {
    box.append(h('div', { class: 'card' },
      h('div', { class: 'mhead' },
        h('h2', { style: 'margin:0' }, '*STANDAR (Belum Ada)'),
        h('button', { type: 'button', class: 'btn primary small', onclick: () => addManualStdInjection(null) }, '+ Buat Baris Standar')
      )
    ));
  }

  (viewStdSets || []).forEach(s => {
    const st = computeStdStats(s, { useIs });
    const pdfBtns = pdfBtnsFor(s.sourceFiles);
    const stripEl = h('div', { class: 'std-stat-strip' });
    const drawStrip = (stats) => {
      stripEl.innerHTML = '';
      if (isCalib) {
        const lvCount = syncCalibLevelsFromStdRows(p.calib, s, isIs).length;
        [
          ['Jumlah Injeksi Standar', String(stats.n), ''],
          ['Level Konsentrasi Terdeteksi', String(lvCount), lvCount >= 2 ? 'var(--ok)' : 'var(--err)'],
          ['Rata-Rata Tailing Factor', isFinite(stats.meanTail) ? fmt(stats.meanTail, 2) : '–', ''],
          ['Rata-Rata Theoretical Plates', isFinite(stats.meanPlates) ? fmt(stats.meanPlates, 0) : '–', '']
        ].forEach(([lbl, val, clr]) => {
          stripEl.append(h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, lbl), h('span', { class: 'val', style: clr ? `color:${clr}` : '' }, val)));
        });
        return;
      }
      const bad = isFinite(stats.rsdArea) && stats.rsdArea > rsdLim;
      [
        [isIs ? 'Rata-Rata Rasio (A/IS)' : (isVierordt ? `Rata-Rata Abs λ1 (${vCfg.lambda1})` : 'Rata-Rata Area Standar'), isFinite(stats.meanArea) ? fmt(stats.meanArea, 4) : '–', ''],
        [isIs ? 'SD Rasio' : 'SD Area', isFinite(stats.sdArea) ? fmt(stats.sdArea, 4) : '–', ''],
        [(isIs ? '%RSD Rasio' : '%RSD Area') + ` (≤ ${fmt(rsdLim, 1)}%)`, isFinite(stats.rsdArea) ? fmt(stats.rsdArea, 2) + '%' : '–', bad ? 'var(--err)' : (isFinite(stats.rsdArea) ? 'var(--ok)' : '')],
        ['Rata-Rata Tailing Factor', isFinite(stats.meanTail) ? fmt(stats.meanTail, 2) : '–', ''],
        ['Rata-Rata Theoretical Plates', isFinite(stats.meanPlates) ? fmt(stats.meanPlates, 0) : '–', '']
      ].forEach(([lbl, val, clr]) => {
        stripEl.append(h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, lbl), h('span', { class: 'val', style: clr ? `color:${clr}` : '' }, val)));
      });
    };
    drawStrip(st);

    const stdTbody = h('tbody', null, s.stdRows.map((r, i) => {
      const cells = [
        h('td', { class: 'ctr', style: 'font-weight:600' }, String(i + 1)),
        h('td', { class: 'lft' }, h('input', { type: 'text', class: 'txt-in', value: r.name || '', onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); } })),
        isCalib ? h('td', { class: 'ctr' }, h('span', { class: 'badge info small' }, extractCalibLevelKey(r.name).label)) : null,
        !isVierordt ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: '–', value: isFinite(toNum(r.rt)) ? String(r.rt) : '', oninput: e => { updateRowEdit(r.rowKey, 'rt', toNum(e.target.value)); } })) : null,
        h('td', null, h('input', {
          type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(r.area)) ? ' miss' : ''), placeholder: isVierordt ? 'Abs λ1' : 'Area',
          value: isFinite(toNum(r.area)) ? String(r.area) : '',
          oninput: e => {
            const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v));
            updateRowEdit(r.rowKey, 'area', v);
            const curS = (S.model.stdSets || []).find(x => x.id === s.id) || s;
            drawStrip(computeStdStats(curS, { useIs }));
          }
        })),
        isVierordt ? h('td', null, h('input', {
          type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(r.area2)) ? ' miss' : ''), placeholder: 'Abs λ2',
          value: isFinite(toNum(r.area2)) ? String(r.area2) : '',
          oninput: e => { const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v)); updateRowEdit(r.rowKey, 'area2', v); }
        })) : null,
        isIs ? h('td', { style: r.missingIs ? 'color:var(--err);font-weight:700' : '' }, r.missingIs ? 'Hilang!' : fmt(r.isArea, 4)) : null,
        isIs ? h('td', { style: 'font-weight:600' }, isFinite(r.respVal) ? fmt(r.respVal, 4) : '–') : null,
        !isVierordt ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: 'TF', value: isFinite(toNum(r.tail)) ? String(r.tail) : '', oninput: e => { updateRowEdit(r.rowKey, 'tail', toNum(e.target.value)); const curS = (S.model.stdSets || []).find(x => x.id === s.id) || s; drawStrip(computeStdStats(curS, { useIs })); } })) : null,
        !isVierordt ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: 'Plates', value: isFinite(toNum(r.plates)) ? String(r.plates) : '', oninput: e => { updateRowEdit(r.rowKey, 'plates', toNum(e.target.value)); const curS = (S.model.stdSets || []).find(x => x.id === s.id) || s; drawStrip(computeStdStats(curS, { useIs })); } })) : null,
        h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'file-del-btn', title: 'Hapus baris', onclick: () => removeRowByKey(r.rowKey) }, '×'))
      ].filter(Boolean);
      return h('tr', null, cells);
    }));

    const renderBsSub = (rows, kind, title) => {
      if (!rows || !rows.length) return null;
      const areas = fin(rows.map(r => isIs ? toNum(r.respVal) : toNum(r.area)));
      const rec = (areas.length && isFinite(st.meanArea) && st.meanArea > 0) ? (mean(areas) / st.meanArea) * 100 : NaN;
      const bsMin = toNum(p.critBsMin) || 98.0, bsMax = toNum(p.critBsMax) || 102.0;
      const recOk = isFinite(rec) && rec >= bsMin && rec <= bsMax;
      return h('div', { class: 'point-box' },
        h('div', { class: 'point-head' },
          h('div', { class: 'row' }, h('b', { style: 'font-size:12.5px' }, title), isFinite(rec) ? h('span', { class: 'badge small ' + (recOk ? 'ok' : 'err') }, `Recovery: ${fmt(rec, 2)}%`) : null),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, kind) }, '+ Injeksi'),
            h('button', { type: 'button', class: 'btn small danger-outline', onclick: () => { S.omittedBracketing[`${s.id}|${kind === 'bsMid' ? 'mid' : 'end'}`] = true; rebuild(); } }, 'Sembunyikan')
          )
        ),
        h('div', { class: 'row', style: 'gap:10px' },
          rows.map((r, ri) => h('label', { class: 'f', style: 'width:160px;margin:0' }, r.name || `${title} ${ri + 1}`,
            h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:100%', value: isFinite(toNum(r.area)) ? String(r.area) : '', oninput: e => { updateRowEdit(r.rowKey, 'area', toNum(e.target.value)); } })
          ))
        )
      );
    };

    const bmEl = renderBsSub(s.bsMidRows, 'bsMid', 'Bracketing Mid (BS Mid)');
    const beEl = renderBsSub(s.bsEndRows, 'bsEnd', 'Bracketing End (BS End)');

    box.append(h('div', { class: 'card review-card is-std' },
      h('div', { class: 'mhead' },
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('span', { class: 'badge info' }, '*STANDAR'),
          h('h2', { style: 'margin:0' }, s.name),
          h('span', { class: 'small muted' }, `Sumber: ${s.file || 'Manual'}`),
          ...pdfBtns
        ),
        h('div', { class: 'row', style: 'gap:5px;flex-wrap:wrap' },
          (!s.bsMidRows?.length && !isVierordt) ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsMid') }, '+ BS Mid') : null,
          (!s.bsEndRows?.length && !isVierordt) ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsEnd') }, '+ BS End') : null,
          h('button', { type: 'button', class: 'btn small', onclick: () => addManualStdInjection(s) }, '+ Injeksi Std')
        )
      ),
      !isVierordt ? stripEl : null,
      h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null,
            h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'lft' }, 'Nama Injeksi'),
            isCalib ? h('th', { class: 'ctr' }, 'Level') : null,
            !isVierordt ? h('th', null, 'RT (mnt)') : null,
            h('th', null, isVierordt ? `Abs λ1 (${vCfg.lambda1 || '243'})` : (isSum ? 'Total Area' : 'Area Standar')),
            isVierordt ? h('th', null, `Abs λ2 (${vCfg.lambda2 || '222'})`) : null,
            isIs ? h('th', null, 'Area IS') : null,
            isIs ? h('th', null, 'Rasio (A/IS)') : null,
            !isVierordt ? h('th', null, 'Tailing Factor') : null,
            !isVierordt ? h('th', null, 'Theoretical Plates') : null,
            h('th', { class: 'ctr' }, 'Aksi')
          )),
          stdTbody
        )
      ),
      (bmEl || beEl) ? h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:8px' }, bmEl, beEl) : null
    ));
  });

  // Kartu Kelompok Sampel (*MIXING AWAL, *MIXING AKHIR, *BU ..., *CU ..., *SAMPEL CORE, *SAMPEL COAT)
  (viewGroups || []).forEach(g => {
    const gType = g.groupType || cubu.mode || 'BU';
    const gIsBu = gType === 'BU';
    const reps = (g.points || []).flatMap(pt => pt.reps);
    const isAwalOrCore = /awal|core|inti/i.test(g.name);
    const isAkhirOrCoat = /akhir|final|coat|salut/i.test(g.name);
    const grpCard = h('div', { class: 'assay-group-card' + (isAwalOrCore ? ' is-core' : (isAkhirOrCoat ? ' is-coat' : (gIsBu ? ' is-core' : ' is-coat'))) });

    const stdSel = viewStdSets.length > 1 ? h('select', {
      style: 'width:auto;padding:4px 8px;font-size:12px',
      onchange: e => { S.groupStdMap = S.groupStdMap || {}; S.groupStdMap[g.id] = e.target.value; rebuild(); }
    }, viewStdSets.map(st => h('option', { value: st.id, selected: g.stdId === st.id }, `Acuan: ${st.name}`))) : null;

    const typeToggle = h('div', { class: 'cubu-seg', style: 'transform:scale(0.92);transform-origin:left center' },
      h('button', {
        type: 'button', class: gIsBu ? 'on' : '',
        title: 'Ubah tipe kelompok ini ke Blend Uniformity (BU)',
        onclick: () => { if (!gIsBu) { S.groupTypeOverrides = S.groupTypeOverrides || {}; S.groupTypeOverrides[g.id] = 'BU'; rebuild(); } }
      }, 'BU'),
      h('button', {
        type: 'button', class: !gIsBu ? 'on' : '',
        title: 'Ubah tipe kelompok ini ke Content Uniformity (CU)',
        onclick: () => { if (gIsBu) { S.groupTypeOverrides = S.groupTypeOverrides || {}; S.groupTypeOverrides[g.id] = 'CU'; rebuild(); } }
      }, 'CU')
    );

    grpCard.append(h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;align-items:center' },
        h('span', { class: 'badge ' + (gIsBu ? 'test' : 'ref') }, gType),
        h('span', { class: 'badge ' + (isAwalOrCore ? 'test' : (isAkhirOrCoat ? 'ref' : 'info')) }, `*${g.name.toUpperCase()}`),
        h('input', {
          type: 'text', value: g.name, style: 'width:200px;font-weight:700;padding:4px 8px;font-size:13px',
          onchange: e => {
            const v = e.target.value.trim(); if (!v) return;
            if (g.isManual) { const cg = (S.customGroups || []).find(x => x.id === g.id); if (cg) cg.name = v; }
            else { S.groupNameOverrides = S.groupNameOverrides || {}; S.groupNameOverrides[g.id] = v; }
            rebuild();
          }
        }),
        typeToggle,
        stdSel,
        h('span', { class: 'small muted' }, `${reps.length} ${gIsBu ? 'posisi' : 'unit'}`),
        ...pdfBtnsFor(g.sourceFiles)
      ),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualVierordtRow() }, '+ Tambah Baris 2λ') : null,
        h('button', {
          type: 'button', class: 'btn small',
          onclick: () => {
            const nextNo = reps.length + 1;
            const posM = gIsBu ? (BU_POSITIONS[nextNo - 1] || BU_POSITIONS[BU_POSITIONS.length - 1]) : null;
            const nm = gIsBu ? `${g.origName} ${posM ? posM.key : nextNo}` : `${g.origName} Unit ${nextNo}`;
            let mf = S.files.find(x => x && x.name === 'Input Manual');
            if (!mf) { mf = { id: 'manual_f', kind: 'text', name: 'Input Manual', rows: [], meta: {} }; S.files.push(mf); }
            S.sessionAiNameMap[`Input Manual::${nm}`] = { type: 'sample', groupType: gType, groupName: g.origName, pointName: 'Utama', posKey: posM ? posM.key : undefined, repNo: nextNo };
            mf.rows.push({ name: nm, rt: NaN, area: NaN });
            rebuild();
          }
        }, gIsBu ? '+ Posisi' : '+ Unit'),
        g.isManual ? h('button', {
          type: 'button', class: 'btn small danger-outline',
          onclick: async () => {
            if (!(await askConfirm(`Hapus kelompok "${g.name}"?`, { title: 'Hapus Kelompok', confirmLabel: 'Hapus', danger: true }))) return;
            S.customGroups = (S.customGroups || []).filter(x => x.id !== g.id);
            rebuild();
          }
        }, 'Hapus') : null
      )
    ));

    grpCard.append(h('div', { class: 'tblwrap', style: 'margin:0' },
      h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null,
          h('th', { class: gIsBu ? 'lft' : 'ctr' }, gIsBu ? 'Posisi Mixer' : 'Unit'),
          h('th', { class: 'lft' }, 'Nama di Instrumen'),
          !isVierordt ? h('th', null, 'RT (mnt)') : null,
          h('th', null, isVierordt ? `Abs λ1 (${vCfg.lambda1 || '243'})` : (isSum ? 'Total Area' : 'Area Sampel')),
          isVierordt ? h('th', null, `Abs λ2 (${vCfg.lambda2 || '222'})`) : null,
          isIs ? h('th', null, 'Area IS') : null,
          isIs ? h('th', null, 'Rasio (A/IS)') : null,
          h('th', { class: 'lft' }, 'Berkas Sumber'),
          h('th', { class: 'ctr' }, 'Aksi')
        )),
        h('tbody', null, reps.map((r, ri) => {
          const posCell = gIsBu ? h('td', { class: 'lft' },
            h('select', {
              style: 'width:155px;padding:4px 7px;font-size:12px;font-weight:600',
              onchange: e => {
                const chosenPos = BU_POSITIONS.find(bp => bp.key === e.target.value) || BU_POSITIONS[0];
                if (!S.rowEdits) S.rowEdits = {};
                S.rowEdits[r.rowKey] = { ...(S.rowEdits[r.rowKey] || {}), posKey: chosenPos.key, repNo: chosenPos.rank };
                rebuild();
              }
            }, BU_POSITIONS.map(bp => h('option', { value: bp.key, selected: (r.posKey || '') === bp.key }, bp.key)))
          ) : h('td', { class: 'ctr', style: 'font-weight:700' }, `Unit ${r.repNo || ri + 1}`);

          return h('tr', null,
            posCell,
            h('td', { class: 'lft' }, h('input', { type: 'text', class: 'txt-in', value: r.name || '', onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); } })),
            !isVierordt ? h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num', placeholder: '–', value: isFinite(toNum(r.rt)) ? String(r.rt) : '', oninput: e => { updateRowEdit(r.rowKey, 'rt', toNum(e.target.value)); } })) : null,
            h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(r.area)) ? ' miss' : ''), placeholder: isVierordt ? 'Abs λ1' : 'Area',
              value: isFinite(toNum(r.area)) ? String(r.area) : '',
              oninput: e => { const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v)); updateRowEdit(r.rowKey, 'area', v); }
            })),
            isVierordt ? h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(r.area2)) ? ' miss' : ''), placeholder: 'Abs λ2',
              value: isFinite(toNum(r.area2)) ? String(r.area2) : '',
              oninput: e => { const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v)); updateRowEdit(r.rowKey, 'area2', v); }
            })) : null,
            isIs ? h('td', { style: r.missingIs ? 'color:var(--err);font-weight:700' : '' }, r.missingIs ? 'Hilang!' : fmt(r.isArea, 4)) : null,
            isIs ? h('td', { style: 'font-weight:600' }, isFinite(r.respVal) ? fmt(r.respVal, 4) : '–') : null,
            h('td', { class: 'lft small muted' }, r.file || 'Manual'),
            h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'file-del-btn', title: 'Hapus baris', onclick: () => removeRowByKey(r.rowKey) }, '×'))
          );
        }))
      )
    ));
    box.append(grpCard);
  });

  // Injeksi Belum Terpetakan (unassigned)
  if (model.unassigned && model.unassigned.length) {
    box.append(h('div', { class: 'card', style: 'border-color:var(--warn-line)' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px' },
        h('div', { class: 'row' }, h('span', { class: 'badge warn' }, `${model.unassigned.length} Baris`), h('h2', { style: 'margin:0' }, 'Injeksi Belum Terpetakan')),
        h('button', { type: 'button', class: 'btn primary small', onclick: () => openPreStep2Modal(analyzePendingAssayResolutions()) }, '✨ Petakan Sekaligus / Gunakan AI Gemini')
      ),
      h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null,
            h('th', { class: 'lft' }, 'Nama Injeksi'), h('th', null, 'RT'), h('th', null, 'Area'),
            h('th', { class: 'lft' }, 'Berkas'), h('th', { class: 'lft' }, 'Tetapkan Sebagai')
          )),
          h('tbody', null, model.unassigned.map(inj => {
            const actSel = h('select', { style: 'width:205px;padding:4px 8px;font-size:12px' },
              h('option', { value: '' }, '-- Pilih Pemetaan --'),
              h('option', { value: 'uks' }, 'Larutan UKS (SST)'),
              h('option', { value: 'std' }, 'Larutan Standar'),
              h('option', { value: 'bsMid' }, 'Bracketing Mid (BS Mid)'),
              h('option', { value: 'bsEnd' }, 'Bracketing End (BS End)'),
              h('option', { value: 'bu_awal' }, 'BU · Mixing Awal'),
              h('option', { value: 'bu_akhir' }, 'BU · Mixing Akhir'),
              h('option', { value: 'cu_core' }, 'CU · Sampel Core'),
              h('option', { value: 'cu_coat' }, 'CU · Sampel Coat'),
              h('option', { value: 'ignore' }, 'Abaikan (Blank/Wash)')
            );
            actSel.onchange = () => {
              const v = actSel.value; if (!v) return;
              const key = `${inj.file}::${inj.name}`;
              if (['ignore', 'uks', 'std', 'bsMid', 'bsEnd'].includes(v)) {
                S.sessionAiNameMap[key] = { type: v };
              } else {
                const gMap = { bu_awal: 'Mixing Awal', bu_akhir: 'Mixing Akhir', cu_core: 'Sampel Core', cu_coat: 'Sampel Coat' };
                S.sessionAiNameMap[key] = { type: 'sample', groupName: gMap[v] || 'Sampel Uji', pointName: 'Utama' };
              }
              rebuild();
            };
            return h('tr', null,
              h('td', { class: 'lft', style: 'font-weight:600' }, inj.name),
              h('td', null, isFinite(inj.rt) ? fmt(inj.rt, 2) : '–'),
              h('td', null, isFinite(inj.area) ? fmt(inj.area, 4) : '–'),
              h('td', { class: 'lft small muted' }, inj.file || ''),
              h('td', { class: 'lft' }, actSel)
            );
          }))
        )
      )
    ));
  }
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
        instrument: String(r[12] || 'HPLC').trim(),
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
        instrument: String(r[11] || 'HPLC').trim(),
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
      p.instrument || 'HPLC', p.methodRef || '', p.stdBasis || 'as is basis',
      p.useMr ? 'YA' : 'TIDAK', p.mrActive || '', p.mrWs || '',
      p.defaultDs || '', p.defaultDu || '', JSON.stringify(p.sstRules || []), JSON.stringify(extra),
      p.scientist || 'AD Analyst', nowStr
    ];
  }
  return [
    p.sampleName || '', p.stdName || '', cubu.cuMethod || 'cu_assay',
    p.labelClaim || '', cubu.cuTargetT || '100.0', cubu.cuL1 || '15.0', cubu.cuL2 || '25.0',
    cubu.cuLowerSpec || '90.0', cubu.cuUpperSpec || '110.0', cubu.wvAssayPct || '100.0', cubu.wvUseTare ? 'YA' : 'TIDAK',
    p.instrument || 'HPLC', p.methodRef || '', p.stdBasis || 'as is basis',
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
  const target = (sp.sheets || []).find(s => s.properties.title.trim().toLowerCase() === targetTab.toLowerCase());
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
  if (it.productName) { p.sampleName = it.productName; p._loadedMethodName = it.productName; }
  if (it.stdName) p.stdName = it.stdName;
  if (it.labelClaim) p.labelClaim = it.labelClaim;
  if (it.instrument) p.instrument = it.instrument;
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
    if (it.extra.projectName) p.projectName = it.extra.projectName;
    if (it.extra.sampleManufacturer) p.sampleManufacturer = it.extra.sampleManufacturer;
  }
  METHOD_DB.notice = `Metode "${it.productName}" dari [${it.sourceTab || getActiveCubuDbTab()}] diterapkan.`;
  S._crossImportOpen = false;
  rebuild();
}

async function saveCurrentMethodToDb() {
  const id = getMethodDbId();
  if (!id) { await askNotice('Hubungkan ID Database Metode terlebih dahulu (klik ikon ⚙).'); return; }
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
    p._loadedMethodName = p.sampleName.trim();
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
  const listBox = h('div');
  const statusEl = h('span', { class: 'small muted' });
  const noticeBox = h('div');
  const openLinkSlot = h('span');

  const searchInp = h('input', {
    type: 'text',
    placeholder: `Auto-fill produk tersimpan (${tabName})…`,
    value: S._methodDbQuery || '',
    style: 'flex:1;min-width:190px;padding:5px 9px;font-size:12.5px',
    onfocus: () => { if (id && METHOD_DB.status === 'idle') loadMethodDb(false); else drawBody(); },
    oninput: e => { S._methodDbQuery = e.target.value; drawBody(); }
  });

  function drawBody() {
    listBox.innerHTML = '';
    noticeBox.innerHTML = '';
    openLinkSlot.innerHTML = '';
    if (id) {
      openLinkSlot.append(h('a', { href: `https://docs.google.com/spreadsheets/d/${id}/edit`, target: '_blank', rel: 'noopener', class: 'link small' }, 'Sheet ↗'));
    }
    if (METHOD_DB.notice) {
      noticeBox.append(h('div', { class: 'banner info', style: 'margin:8px 0 0;padding:6px 10px;font-size:12px' }, METHOD_DB.notice));
    }
    if (METHOD_DB.status === 'loading' || METHOD_DB.busy) { statusEl.textContent = METHOD_DB.busy ? 'Menyimpan…' : 'Memuat…'; return; }
    if (METHOD_DB.status === 'error') {
      statusEl.textContent = '';
      listBox.append(h('div', { class: 'banner warn', style: 'margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap' },
        h('span', null, `Database Metode: ${METHOD_DB.error}`),
        h('button', { type: 'button', class: 'btn small', onclick: () => loadMethodDb(true) }, '↻ Coba Lagi')
      ));
      return;
    }
    if (METHOD_DB.status !== 'ready') { statusEl.textContent = id ? '' : 'Belum terhubung'; return; }
    statusEl.textContent = `${METHOD_DB.items.length} metode`;
    const q = (S._methodDbQuery || '').trim();
    const showAll = !q && METHOD_DB.items.length > 0 && METHOD_DB.items.length <= 15 && typeof document !== 'undefined' && document.activeElement === searchInp;
    if (!q && !showAll) return;
    const hits = searchMethodDb(q);
    if (!hits.length) { listBox.append(h('div', { class: 'small muted', style: 'margin-top:6px' }, 'Tidak ada metode produk yang cocok.')); return; }
    listBox.append(h('div', { class: 'stddb-list' },
      h('table', null,
        h('thead', null, h('tr', null,
          h('th', null, 'Nama Produk'), h('th', null, 'Zat Aktif'), h('th', null, 'Mode'),
          h('th', null, 'L (mg)'), h('th', null, 'Ds / Du'), h('th', null, 'Kriteria')
        )),
        h('tbody', null, hits.map(it => h('tr', {
          class: 'pick', title: 'Klik untuk auto-fill parameter metode',
          onclick: () => applyMethodDbItem(it)
        },
          h('td', null, h('b', null, it.productName)),
          h('td', null, it.stdName || '–'),
          h('td', null, it.cubuMode === 'BU' ? (it.buWeighMode === 'direct_wu' ? 'BU Direct Wu' : 'BU Vial Tare') : (it.cuMethod === 'wv' ? 'CU WV' : 'CU Instrumen')),
          h('td', null, it.labelClaim || '–'),
          h('td', null, `${it.defaultDs || '–'} / ${it.defaultDu || '–'}`),
          h('td', { class: 'small' }, it.cubuMode === 'BU' ? `SD ≤ ${it.sdMax}% · RSD ≤ ${it.rsdMax}%` : `L1 ${it.cuL1 || '15.0'} · T ${it.cuTargetT || '100.0'}%`)
        )))
      )
    ));
  }

  let settingsEl = null;
  if (S._methodDbSettingsOpen) {
    const linkInp = h('input', {
      type: 'text',
      value: id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : '',
      placeholder: 'Tempel URL / ID Spreadsheet Database Master Metode Produk…',
      style: 'font-family:monospace;font-size:11.5px'
    });
    settingsEl = h('div', { style: 'margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)' },
      h('div', { class: 'grid', style: 'grid-template-columns:1fr' },
        h('label', { class: 'f' }, `Link Spreadsheet Database Metode (${tabName})`, linkInp),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { type: 'button', class: 'btn small primary', onclick: () => {
            const raw = (linkInp.value || '').trim();
            const parsed = parseSheetIdFromInput(raw);
            if (!parsed) { askNotice('URL atau ID spreadsheet tidak valid.'); return; }
            try { setMethodDbId(parsed); S._methodDbSettingsOpen = false; loadMethodDb(true); }
            catch (e) { askNotice(e.message); }
          } }, 'Hubungkan Link'),
          h('button', { type: 'button', class: 'btn small', onclick: () => createMethodDbSheet() }, '＋ Buat DB Metode Baru'),
          id ? h('button', { type: 'button', class: 'btn small', onclick: () => { setMethodDbId(''); S._methodDbSettingsOpen = false; renderParams(); } }, 'Putuskan Link') : null
        )
      )
    );
  }

  const card = h('div', { class: 'card mdb-card', style: 'padding:10px 14px;margin-bottom:10px' },
    h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
      h('span', { class: 'sec-chip crt' }, 'METODE'),
      searchInp,
      S.params._loadedMethodName ? h('span', { class: 'badge ok small' }, `✓ ${S.params._loadedMethodName}`) : null,
      statusEl,
      openLinkSlot,
      h('div', { class: 'row', style: 'gap:5px;flex-wrap:wrap' },
        h('div', { class: 'cubu-cross-wrap' },
          h('button', { type: 'button', class: 'btn small', onclick: () => { S._crossImportOpen = !S._crossImportOpen; if (S._crossImportOpen && id) loadCrossAssayForCubu(false); else renderParams(); } }, 'Tarik dari Assay ▾'),
          S._crossImportOpen ? h('div', { class: 'cubu-cross-menu', onclick: e => e.stopPropagation() },
            !id ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Hubungkan ID DB via ikon ⚙ terlebih dahulu.')
              : (CUBU_CROSS_CACHE.status === 'loading' ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Memuat Master Metode Assay…')
                : (!CUBU_CROSS_CACHE.items.length ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Tidak ada entri di Master Metode Assay.')
                  : CUBU_CROSS_CACHE.items.map(ci => h('button', { type: 'button', class: 'cubu-cross-item', onclick: () => applyMethodDbItem(ci) },
                    h('b', { style: 'font-size:12px' }, ci.productName),
                    h('span', { class: 'small muted' }, `${ci.stdName}${ci.labelClaim ? ' · L=' + ci.labelClaim + ' mg' : ''}`)
                  ))
                )
              )
          ) : null
        ),
        id ? h('button', { type: 'button', class: 'btn small primary', disabled: METHOD_DB.busy, onclick: () => saveCurrentMethodToDb() }, 'Simpan Metode') : null,
        h('button', { type: 'button', class: 'btn small p3-icon-btn', title: 'Muat ulang database metode', 'aria-label': 'Muat ulang database metode', onclick: () => loadMethodDb(true) }, '↻'),
        h('button', { type: 'button', class: 'btn small p3-icon-btn', title: 'Pengaturan link Database Metode', 'aria-label': 'Pengaturan link Database Metode', onclick: () => { S._methodDbSettingsOpen = !S._methodDbSettingsOpen; renderParams(); } }, '⚙')
      )
    ),
    noticeBox,
    listBox,
    settingsEl
  );
  drawBody();
  return card;
}

// ==================== STEP 3: PARAMETER BU / CU / WV (MENGIKUTI ASSAY STUDIO v1.5.0) ====================
async function resetAllParams() {
  const ok = await askConfirm(
    'Kosongkan seluruh isian identitas, pengenceran, standar, dan bobot penimbangan BU/CU kembali ke kondisi bersih?',
    { title: 'Kosongkan Semua Isian?', confirmLabel: 'Kosongkan', cancelLabel: 'Batal', danger: true }
  );
  if (!ok) return;
  S.params = createBlankParams();
  S.stdParams = {};
  S.pointParams = {};
  S.repWeights = {};
  S.buVialWeights = {};
  S.repQty = { unit: {}, liquid: {}, liquid_weight: {} };
  S.groupMeta = {};
  S.vierordtFileRole = {};
  S.exportLayout = 'auto';
  S._activeAnalyteIdx = 0;
  S._activeP4AnalyteIdx = 0;
  S._stdDbQuery = '';
  S._methodDbQuery = '';
  S._bmAiStatus = null;
  S._bmAiBusy = false;
  S._idCollapsed = false;
  S.model = buildAssayModel();
  if (S.model) {
    S.model.stdSets.forEach(s => { S.stdParams[s.id] = { ws: '', ds: '' }; });
    S.model.groups.forEach(g => g.points.forEach(pt => { S.pointParams[pt.id] = { avgWt: '', du: '', bj: '' }; }));
  }
  renderScenarioBarStep1();
  renderParams();
  const focusFirst = () => {
    const el = $('#p3Sec1 .role-card.is-test input:not([type="checkbox"]):not([disabled]):not([readonly])')
      || $('#p3Sec1 input:not([type="checkbox"]):not([disabled]):not([readonly])');
    if (el && typeof el.focus === 'function') {
      try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
    }
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(focusFirst);
  else setTimeout(focusFirst, 0);
}

function openPasteWeightsModal() {
  const root = $('#resModalRoot');
  const cubu = ensureCubuCfg(S.params);
  const isBu = (S.model?.groups || []).some(g => (g.groupType || cubu.mode) === 'BU') || (!(S.model?.groups || []).length && cubu.mode === 'BU');
  const isWv = cubu.mode === 'CU' && cubu.cuMethod === 'wv' && !(S.model?.groups || []).some(g => g.groupType === 'BU');
  const ta = h('textarea', {
    style: 'min-height:150px;font-family:monospace',
    placeholder: isWv
      ? (cubu.wvUseTare ? 'Tempel W(isi+cangkang)<TAB>W(cangkang) per baris…' : 'Tempel Bobot Bersih w_i (mg) per baris…')
      : (cubu.buWeighMode === 'vial_tare' ? 'Tempel W(vial+isi)<TAB>W(vial kosong) per baris…' : 'Tempel Bobot Sampel Wu (mg) per baris…')
  });
  const closeFn = (ov) => { if (root) root.innerHTML = ''; else ov.remove(); };
  const backdrop = h('div', { class: 'udt-modal-backdrop', onclick: e => { if (e.target === backdrop) closeFn(backdrop); } },
    h('div', { class: 'udt-modal', style: 'max-width:500px', onclick: e => e.stopPropagation() },
      h('div', { class: 'udt-modal-head' },
        h('div', null,
          h('h3', null, isWv ? 'Tempel Daftar Bobot Satuan WV' : 'Tempel Daftar Penimbangan BU'),
          h('p', null, isWv ? 'Satu baris per unit (pisahkan Gross & Tare dengan TAB atau titik koma bila mode tare).' : 'Satu baris per titik posisi mixer (pisahkan W(vial+isi) & W(vial kosong) dengan TAB).')
        ),
        h('button', { type: 'button', class: 'btn small', onclick: () => closeFn(backdrop) }, 'Tutup')
      ),
      h('div', { class: 'udt-modal-body' }, ta),
      h('div', { class: 'udt-modal-foot' },
        h('span', { class: 'small muted' }, isWv ? `${cubu.wvWeights.length} slot unit` : 'Diterapkan ke kelompok BU sesuai urutan posisi'),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => closeFn(backdrop) }, 'Batal'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => {
            const lines = (ta.value || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            if (isWv) {
              lines.forEach((ln, i) => {
                if (!cubu.wvWeights[i]) return;
                const cols = ln.split(/[\t;]+/).map(x => x.trim());
                if (cubu.wvUseTare && cols.length >= 2) { cubu.wvWeights[i].gross = cols[0]; cubu.wvWeights[i].tare = cols[1]; }
                else { cubu.wvWeights[i].net = cols[0]; }
              });
            } else if (isBu) {
              const allReps = (S.model?.groups || []).filter(g => (g.groupType || cubu.mode) === 'BU').flatMap(g => g.points.flatMap(pt => pt.reps));
              lines.forEach((ln, i) => {
                if (!allReps[i]) return;
                const vw = getBuVialObj(allReps[i].rowKey);
                const cols = ln.split(/[\t;]+/).map(x => x.trim());
                if (cubu.buWeighMode === 'vial_tare' && cols.length >= 2) { vw.gross = cols[0]; vw.tare = cols[1]; }
                else { vw.wu = cols[0]; S.repWeights[allReps[i].rowKey] = cols[0]; }
              });
            }
            closeFn(backdrop);
            renderParams();
          } }, 'Terapkan')
        )
      )
    )
  );
  if (root) { root.innerHTML = ''; root.append(backdrop); }
  else document.body.append(backdrop);
}

function renderParams() {
  const box = $('#p3body');
  if (!box) return;
  box.innerHTML = '';
  const p = S.params || (S.params = createBlankParams());
  const cubu = ensureCubuCfg(p);
  const isBu = cubu.mode === 'BU';
  const isWv = !isBu && cubu.cuMethod === 'wv';
  if (!S.model && !isWv) S.model = buildAssayModel();
  const model = S.model || { uksSets: [], stdSets: [], groups: [], detectedCompounds: [], isFdc: false, isActive: false };
  const hasAnyBu = !isWv && ((model.groups || []).length ? (model.groups || []).some(g => (g.groupType || cubu.mode) === 'BU') : isBu);
  const hasAnyCu = !isWv && ((model.groups || []).length ? (model.groups || []).some(g => (g.groupType || cubu.mode) === 'CU') : !isBu);
  const isMixed = hasAnyBu && hasAnyCu;

  const isVierordt = !isWv && p.quantMode === 'vierordt';
  const isCalib = !isWv && p.quantMode === 'calib_linear';
  const quantMode = isVierordt ? 'vierordt' : (isCalib ? 'calib_linear' : 'ext_1pt');
  const isFdc = Boolean(!isWv && !isVierordt && model.isFdc && Array.isArray(p.analytes) && p.analytes.length >= 2);
  const activeIdx = Math.min(S._activeAnalyteIdx || 0, isFdc ? p.analytes.length - 1 : (isVierordt ? 1 : 0));
  const activeAm = (isFdc && model.analyteModels) ? model.analyteModels[activeIdx] : null;
  const activeAn = isFdc ? p.analytes[activeIdx] : (isVierordt ? (activeIdx === 1 ? p.vierordt.stdY : p.vierordt.stdX) : null);
  const tgt = activeAn || p;
  const viewStdSets = (isFdc && activeAm) ? (activeAm.stdSets || []) : (model.stdSets || []);
  const activeCalibCfg = (isFdc && activeAn && activeAn.calib) ? activeAn.calib : p.calib;

  // Kartu 0: Database Master Metode (1-baris ringkas ala Assay + Tarik dari Assay)
  box.append(buildMethodDbCard());

  // Strip Fokus Interaktif 4 Chip + Isi Kolom Kosong
  const scrollToSec = id => (typeof document !== 'undefined' && document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  const chip1 = h('button', { type: 'button', class: 'p3-focus-chip', onclick: () => scrollToSec('p3Sec1') });
  const chip2 = h('button', { type: 'button', class: 'p3-focus-chip', onclick: () => scrollToSec('p3Sec2') });
  const chip3 = h('button', { type: 'button', class: 'p3-focus-chip', onclick: () => scrollToSec('p3Sec3') });
  const sstCntNow = (!isWv && !isVierordt) ? ensureSstRules(p).length : 0;
  const chip4 = h('button', { type: 'button', class: 'p3-focus-chip', onclick: () => scrollToSec('p3Sec4') },
    isMixed
      ? `4. SD≤${cubu.buCrit.sdMax || '3.0'}% · AV≤${cubu.cuL1 || '15.0'} · ${sstCntNow} SST`
      : (hasAnyBu ? `4. SD≤${cubu.buCrit.sdMax || '3.0'}% · ${sstCntNow} SST` : `4. AV≤${cubu.cuL1 || '15.0'} (T ${cubu.cuTargetT || '100.0'}%)`));
  const jumpSlot = h('div');
  const idBadgeEl = h('span', { class: 'badge small' });
  const calcBadgeEl = h('span', { class: 'badge small' });

  const computeFocusState = () => {
    const prodOk = Boolean(String(p.sampleName || '').trim());
    let idReady = prodOk;
    if (!isWv && quantMode !== 'calib_linear' && (!isVierordt || p.vierordt?.absSource !== 'manual_a1pct')) {
      idReady = prodOk && (isFdc
        ? p.analytes.every(an => isFinite(toNum(an.stdPotency)) && toNum(an.stdPotency) > 0)
        : (isVierordt ? (isFinite(toNum(p.vierordt?.stdX?.stdPotency)) && isFinite(toNum(p.vierordt?.stdY?.stdPotency))) : (isFinite(toNum(p.stdPotency)) && toNum(p.stdPotency) > 0)));
    }
    let calcReady = false;
    const duDefOk = parseDilutionExpr(p.defaultDu).valid;
    if (isWv) {
      calcReady = isFinite(toNum(cubu.wvAssayPct)) && toNum(cubu.wvAssayPct) > 0;
    } else if (isVierordt) {
      const v = p.vierordt || createDefaultVierordtConfig();
      const lOk = isFinite(toNum(v.stdX.labelClaim)) && toNum(v.stdX.labelClaim) > 0 && isFinite(toNum(v.stdY.labelClaim)) && toNum(v.stdY.labelClaim) > 0;
      const buOk = !hasAnyBu || (isFinite(toNum(cubu.buAvgWt)) && toNum(cubu.buAvgWt) > 0);
      const vrChk = computeVierordtResults(model, p, {});
      calcReady = Boolean(lOk && duDefOk && buOk && vrChk.vierordtMatrix?.matrixValid);
    } else if (quantMode === 'calib_linear') {
      const cr = computeLinearRegression(activeCalibCfg, viewStdSets[0] || null, computeEffectivePotency(tgt), { useIs: model.isActive });
      const lOk = isFinite(toNum(tgt.labelClaim || p.labelClaim)) && toNum(tgt.labelClaim || p.labelClaim) > 0;
      const buOk = !hasAnyBu || (isFinite(toNum(tgt.avgWt || cubu.buAvgWt)) && toNum(tgt.avgWt || cubu.buAvgWt) > 0);
      calcReady = Boolean(cr.valid && lOk && duDefOk && buOk);
    } else {
      const lOk = isFinite(toNum(tgt.labelClaim || p.labelClaim)) && toNum(tgt.labelClaim || p.labelClaim) > 0;
      const buOk = !hasAnyBu || (isFinite(toNum(tgt.avgWt || cubu.buAvgWt)) && toNum(tgt.avgWt || cubu.buAvgWt) > 0);
      const stdAllOk = viewStdSets.length > 0 && viewStdSets.every(s => {
        const sp = getStdParamObj(s.id);
        const wsV = toNum((sp.ws !== undefined && String(sp.ws).trim() !== '') ? sp.ws : tgt.ws);
        const dsP = parseDilutionExpr((sp.ds !== undefined && String(sp.ds).trim() !== '') ? sp.ds : (tgt.ds || p.defaultDs));
        return isFinite(wsV) && wsV > 0 && dsP.valid && dsP.value > 0;
      });
      calcReady = Boolean(lOk && duDefOk && buOk && stdAllOk);
    }

    let missingWt = 0;
    if (isWv) {
      cubu.wvWeights.forEach(rw => {
        const w = cubu.wvUseTare ? (toNum(rw.gross) - toNum(rw.tare)) : toNum(rw.net);
        if (!isFinite(w) || w <= 0) missingWt++;
      });
    } else if (hasAnyBu) {
      (model.groups || []).filter(g => (g.groupType || cubu.mode) === 'BU').forEach(g => g.points.forEach(pt => pt.reps.forEach(r => {
        const vw = getBuVialObj(r.rowKey);
        const wu = cubu.buWeighMode === 'vial_tare' ? (toNum(vw.gross) - toNum(vw.tare)) : toNum(vw.wu);
        if (!isFinite(wu) || wu <= 0) missingWt++;
      })));
    }
    const wtReady = hasAnyBu ? ((model.groups || []).length > 0 && missingWt === 0) : (isWv ? missingWt === 0 : (model.groups || []).length > 0);
    const domMiss = box.querySelectorAll ? box.querySelectorAll('input.miss').length : 0;
    return { idReady, calcReady, wtReady, missingWt, missTotal: domMiss };
  };

  const updateFocusBar = () => {
    const st = computeFocusState();
    chip1.className = 'p3-focus-chip ' + (st.idReady ? 'is-ok' : 'is-warn');
    chip1.textContent = st.idReady ? (isWv ? '✓ 1. Identitas' : '✓ 1. Identitas & P%') : (isWv ? '1. Identitas' : '1. Identitas & P%');
    chip2.className = 'p3-focus-chip ' + (st.calcReady ? 'is-ok' : 'is-warn');
    chip2.textContent = st.calcReady ? (isWv ? '✓ 2. Assay & Tahap' : '✓ 2. Parameter & Std') : (isWv ? '2. Assay & Tahap' : '2. Parameter & Std');
    chip3.className = 'p3-focus-chip ' + (st.wtReady ? 'is-ok' : 'is-warn');
    chip3.textContent = isMixed
      ? (st.wtReady ? '✓ 3. BU & CU' : `3. Timbang BU (${st.missingWt})`)
      : (hasAnyBu ? (st.wtReady ? '✓ 3. Timbang BU' : `3. Timbang BU (${st.missingWt})`)
        : (isWv ? (st.wtReady ? '✓ 3. Bobot WV' : `3. Bobot WV (${st.missingWt})`) : '✓ 3. Unit CU'));

    idBadgeEl.className = 'badge small ' + (st.idReady ? 'ok' : 'warn');
    idBadgeEl.textContent = st.idReady ? '✓ Lengkap' : 'Lengkapi Nama / P%';
    calcBadgeEl.className = 'badge small ' + (st.calcReady ? 'ok' : 'warn');
    calcBadgeEl.textContent = st.calcReady ? '✓ Lengkap' : 'Lengkapi Parameter';

    jumpSlot.innerHTML = '';
    if (st.missTotal > 0) {
      jumpSlot.append(h('button', {
        type: 'button', class: 'btn small primary',
        onclick: () => {
          if (S._idCollapsed && !st.idReady) { S._idCollapsed = false; renderParams(); }
          const firstM = box.querySelector('input.miss');
          if (firstM) { firstM.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); firstM.focus?.(); }
        }
      }, `Isi Kolom Kosong (${st.missTotal}) ↓`));
    } else {
      jumpSlot.append(h('span', { class: 'badge small ok' }, '✓ Siap ke Langkah 4'));
    }
  };
  window._refreshP3Focus = updateFocusBar;

  box.append(h('div', { class: 'p3-status-strip' },
    h('div', { class: 'p3-status-items' }, chip1, chip2, chip3, chip4),
    jumpSlot
  ));

  // ==================== KARTU 1: IDENTITAS & STANDAR (2 KOLOM ALA ASSAY) ====================
  const syncStdFieldToTopIfPrimary = () => {
    if (tgt !== p && isFdc && activeIdx === 0) {
      p.stdSource = tgt.stdSource; p.stdDbKey = tgt.stdDbKey; p.stdName = tgt.stdName;
      p.stdLsa = tgt.stdLsa; p.stdPotency = tgt.stdPotency; p.stdBasis = tgt.stdBasis;
      p.stdWaterContent = tgt.stdWaterContent; p.useMr = tgt.useMr;
      p.mrActive = tgt.mrActive; p.mrWs = tgt.mrWs;
      p.stdEd = tgt.stdEd; p.stdManufacturer = tgt.stdManufacturer;
    }
  };

  const analyteStdSubtabs = isFdc ? h('div', { class: 'subtab-bar', style: 'margin-bottom:8px' },
    p.analytes.map((an, idx) => h('button', {
      type: 'button', class: 'subtab-pill' + (idx === activeIdx ? ' active' : ''),
      onclick: () => { S._activeAnalyteIdx = idx; renderParams(); }
    }, `${an.name}${an.stdPotency ? ` (${an.stdPotency}%)` : ''}`))
  ) : (isVierordt ? h('div', { class: 'subtab-bar', style: 'margin-bottom:8px' },
    [{ idx: 0, obj: p.vierordt.stdX, tag: 'Standar X' }, { idx: 1, obj: p.vierordt.stdY, tag: 'Standar Y' }].map(it => h('button', {
      type: 'button', class: 'subtab-pill' + (it.idx === activeIdx ? ' active' : ''),
      onclick: () => { S._activeAnalyteIdx = it.idx; renderParams(); }
    }, `${it.tag}: ${it.obj.name || it.tag}${it.obj.stdPotency ? ` (${it.obj.stdPotency}%)` : ''}`))
  ) : null);

  const bmSection = () => {
    const bmPrev = h('div', { class: 'small muted', style: 'margin-top:5px;display:flex;gap:8px;flex-wrap:wrap;align-items:center' });
    const updateBmPrev = () => {
      syncStdFieldToTopIfPrimary();
      bmPrev.innerHTML = '';
      const pot = computeEffectivePotency(tgt);
      const b1 = toNum(tgt.mrActive), b2 = toNum(tgt.mrWs);
      if (isFinite(b1) && b1 > 0 && isFinite(b2) && b2 > 0) {
        bmPrev.append(h('span', { class: 'badge ref small' }, `BM1 / BM2 = ${fmt(b1 / b2, 4)}`));
        if (isFinite(pot.pEff)) bmPrev.append(h('span', null, `Potensi efektif: ${fmt(pot.pEff * pot.mrFactor, 2)}%`));
      }
    };
    updateBmPrev();
    const aiSt = S._bmAiStatus;
    const pcBadge = (info, lbl) => info && info.url
      ? h('a', { href: info.url, target: '_blank', rel: 'noopener', class: 'link small' }, `${lbl}: ${info.title || info.query} (CID ${info.cid}) ↗`)
      : (info && info.title ? h('span', { class: 'small muted' }, `${lbl}: ${info.title}`) : null);

    return h('div', { style: 'margin-top:9px;padding-top:8px;border-top:1px dashed var(--ref-line,var(--line))' },
      h('div', { class: 'row', style: 'justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' },
        h('label', { class: 'checkline', style: 'font-weight:600' },
          h('input', { type: 'checkbox', checked: !!tgt.useMr, onchange: e => { tgt.useMr = e.target.checked; syncStdFieldToTopIfPrimary(); renderParams(); } }),
          h('span', null, 'Koreksi Bobot Molekul (BM1 / BM2)')
        ),
        h('button', {
          type: 'button', class: 'btn small', disabled: !!S._bmAiBusy,
          onclick: () => autoFillBmFromPubChem(tgt),
          title: 'Identifikasi BM1 & BM2 otomatis via PubChem'
        }, S._bmAiBusy ? '⏳ Mencari di PubChem…' : '✨ Auto BM1 & BM2 (PubChem)')
      ),
      tgt.useMr ? h('div', { style: 'margin-top:7px' },
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(170px,1fr))' },
          makeBoundInput(tgt, 'mrActive', 'BM1 (Zat Aktif · g/mol)', { numeric: true, placeholder: 'Misal: 136,19', onUpdate: updateBmPrev }),
          makeBoundInput(tgt, 'mrWs', 'BM2 (Standar Garam/Hidrat · g/mol)', { numeric: true, placeholder: 'Misal: 328,40', onUpdate: updateBmPrev })
        ),
        bmPrev
      ) : null,
      aiSt ? h('div', {
        class: aiSt.kind === 'err' ? 'banner warn' : (aiSt.kind === 'info' ? 'banner info' : 'small muted'),
        style: aiSt.kind === 'ok' ? 'margin-top:6px;padding:6px 8px;border-radius:6px;background:var(--ref-soft);display:flex;flex-direction:column;gap:3px;font-size:11.5px' : 'margin-top:6px;padding:6px 8px;font-size:11.5px'
      },
        aiSt.kind === 'ok'
          ? [h('div', null, aiSt.explanationId || 'BM1 & BM2 terisi dari PubChem.'), (aiSt.active || aiSt.ws) ? h('div', { class: 'row', style: 'gap:10px;flex-wrap:wrap' }, pcBadge(aiSt.active, 'BM1'), pcBadge(aiSt.ws, 'BM2')) : null]
          : aiSt.msg
      ) : null
    );
  };

  const idSummaryBits = [
    p.sampleName || 'Produk belum diisi',
    isBu ? 'Mode BU' : (isWv ? 'Mode WV' : 'Mode CU'),
    !isWv && tgt.stdName ? `Std: ${tgt.stdName}` : null,
    !isWv ? (tgt.stdPotency ? `P = ${tgt.stdPotency}%` : 'P% belum diisi') : `Assay = ${cubu.wvAssayPct || '100.0'}%`,
    !isWv && tgt.useMr ? `BM1/BM2: ${tgt.mrActive || '?'}/${tgt.mrWs || '?'}` : null
  ].filter(Boolean);

  const extraChips = [
    p.instrument || 'HPLC',
    !isWv && tgt.stdBasis === 'anhydrous basis' ? 'Anhydrous basis' : 'As is basis',
    tgt.stdEd ? `ED Std: ${tgt.stdEd}` : null,
    p.sampleEd ? `ED Smp: ${p.sampleEd}` : null,
    p.methodRef || null
  ].filter(Boolean);

  const leftColCard1 = isWv
    ? h('div', { class: 'role-card is-ref', style: 'padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:6px' },
        h('div', { class: 'row', style: 'justify-content:space-between' },
          h('h3', { style: 'margin:0' }, 'Mode Weight Variation (WV)'),
          h('span', { class: 'badge ok small' }, `Assay: ${cubu.wvAssayPct || '100.0'}%`)
        ),
        h('div', { class: 'small muted' }, 'Pengujian CU dengan metode variasi bobot (USP <905>) menggunakan bobot tiap unit tablet/kapsul dan kadar % Assay sediaan — tidak memerlukan penimbangan Larutan Standar RS/WS.')
      )
    : h('div', { class: 'role-card is-ref', style: 'padding:11px 13px' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px' },
          h('h3', { style: 'margin:0' }, `Standar${tgt.stdSource ? ' · ' + tgt.stdSource : ' · RS / WS'}`),
          tgt.stdLsa ? h('span', { class: 'badge ref small' }, tgt.stdLsa) : null
        ),
        analyteStdSubtabs,
        buildStdDbPicker(),
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(160px,1fr))' },
          makeBoundInput(tgt, 'stdName', 'Nama Standar (API)', { placeholder: 'Nama zat aktif', onUpdate: syncStdFieldToTopIfPrimary }),
          makeBoundInput(tgt, 'stdLsa', 'No. LSA / Lot', { placeholder: 'Misal: LSA-25-001', onUpdate: syncStdFieldToTopIfPrimary }),
          makeBoundInput(tgt, 'stdPotency', tgt.stdSource === 'WS' ? 'Potensi P (%) · AS IS' : 'Potensi P (%)', {
            numeric: true, required: quantMode !== 'calib_linear' && (!isVierordt || p.vierordt?.absSource !== 'manual_a1pct'),
            placeholder: 'Misal: 99,60', onUpdate: syncStdFieldToTopIfPrimary
          })
        ),
        bmSection()
      );

  const rightColCard1 = h('div', { class: 'role-card is-test', style: 'padding:11px 13px' },
    h('div', { class: 'mhead', style: 'margin-bottom:8px' },
      h('h3', { style: 'margin:0' }, 'Sampel & Analisa'),
      p.sampleBatch ? h('span', { class: 'badge test small' }, p.sampleBatch) : null
    ),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(160px,1fr))' },
      makeBoundInput(p, 'sampleName', 'Nama Produk', { required: true, placeholder: 'Nama produk & kekuatan' }),
      makeBoundInput(p, 'sampleBatch', 'Nomor Batch', { placeholder: 'Nomor bets / trial' }),
      makeBoundInput(p, 'analysisDate', 'Tanggal Analisa', { placeholder: '18 Desember 2026' }),
      makeBoundInput(p, 'scientist', 'Scientist AD', { placeholder: 'Nama Scientist AD' })
    )
  );

  box.append(h('div', { id: 'p3Sec1', class: 'card review-card is-std p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:' + (S._idCollapsed ? '6px' : '10px') },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'sec-chip std' }, '1'),
        h('h2', { style: 'margin:0' }, 'Identitas & Standar')
      ),
      h('div', { class: 'mhead-meta' },
        idBadgeEl,
        h('button', { type: 'button', class: 'btn small', onclick: () => { S._idCollapsed = !S._idCollapsed; renderParams(); } }, S._idCollapsed ? 'Buka ▾' : 'Lipat ▴')
      )
    ),
    S._idCollapsed
      ? h('div', { class: 'pd-bar' },
          h('div', { class: 'pd-chips' }, idSummaryBits.map(t => h('span', { class: 'badge info small' }, t))),
          h('span', { class: 'small muted' }, `${p.analysisDate || '–'} · ${p.scientist || '–'}`)
        )
      : h('div', null,
          h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px' }, leftColCard1, rightColCard1),
          h('div', { class: 'p3-extra-bar' },
            h('div', { class: 'pd-chips' }, extraChips.map(t => h('span', { class: 'badge info small' }, t))),
            h('button', { type: 'button', class: 'btn small', onclick: () => { S._idExtraOpen = !S._idExtraOpen; renderParams(); } }, S._idExtraOpen ? 'Sembunyikan Detail ▴' : '+ Detail Laporan (ED, Mfg, Manufacturer, Basis) ▾')
          ),
          S._idExtraOpen ? h('div', { style: 'margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)' },
            h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(165px,1fr))' },
              h('label', { class: 'f' }, 'Instrumen Analisis',
                h('select', { onchange: e => { p.instrument = e.target.value; renderParams(); } },
                  ['HPLC', 'UHPLC', 'Spektrofotometer UV-Vis'].map(opt => h('option', { value: opt, selected: (p.instrument || 'HPLC') === opt }, opt))
                )
              ),
              makeBoundInput(p, 'methodRef', 'Referensi Metode', { placeholder: 'MA/AD/PJ/...' }),
              !isWv ? h('label', { class: 'f' }, 'Basis Potensi' + (isFdc ? ` (${tgt.name})` : ''),
                h('select', { onchange: e => { tgt.stdBasis = e.target.value; syncStdFieldToTopIfPrimary(); renderParams(); } },
                  h('option', { value: 'as is basis', selected: (tgt.stdBasis || 'as is basis') === 'as is basis' }, 'As is basis'),
                  h('option', { value: 'anhydrous basis', selected: tgt.stdBasis === 'anhydrous basis' }, 'Anhydrous / Dried basis')
                )
              ) : null,
              (!isWv && tgt.stdBasis === 'anhydrous basis') ? makeBoundInput(tgt, 'stdWaterContent', 'Kadar Air (%)', { numeric: true, placeholder: 'Misal: 0,45', onUpdate: syncStdFieldToTopIfPrimary }) : null,
              !isWv ? makeBoundInput(tgt, 'stdEd', 'ED Standar', { placeholder: 'Mei 2028', onUpdate: syncStdFieldToTopIfPrimary }) : null,
              !isWv ? makeBoundInput(tgt, 'stdManufacturer', 'Manufacturer Standar', { placeholder: 'Pabrik pembuat WS', onUpdate: syncStdFieldToTopIfPrimary }) : null,
              makeBoundInput(p, 'sampleMfgDate', 'Mfg Date Sampel', { placeholder: 'Bulan Tahun' }),
              makeBoundInput(p, 'sampleEd', 'ED Sampel', { placeholder: 'Bulan Tahun' }),
              makeBoundInput(p, 'sampleManufacturer', 'Manufacturer Sampel', { placeholder: 'PT. Pharos Indonesia' }),
              makeBoundInput(p, 'projectName', 'Nama Proyek (Cover)', { placeholder: 'New Product Development' })
            )
          ) : null
        )
  ));

  // ==================== KARTU 2: PARAMETER HITUNG & STANDAR (MENDUKUNG EXT, CALIB, VIERORDT, WV) ====================
  const renderStdBoxForSingleOrFdc = () => {
    const el = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
    if (!viewStdSets.length) {
      el.append(h('div', { class: 'banner warn', style: 'margin:0' }, 'Belum ada Larutan Standar di Langkah 2.'));
    } else {
      viewStdSets.forEach((s, idx) => {
        const sp = getStdParamObj(s.id);
        if (isFdc && activeAn) {
          if (!String(sp.ws || '').trim() && (activeAn.ws || activeAn.stdWs)) sp.ws = activeAn.ws || activeAn.stdWs;
          if (!String(sp.ds || '').trim() && activeAn.ds) sp.ds = activeAn.ds;
        }
        el.append(h('div', { class: 'point-box', style: 'margin-top:0' },
          h('div', { class: 'point-head', style: 'margin-bottom:6px;padding-bottom:5px' },
            h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'badge info small' }, '*STANDAR'), h('b', { style: 'font-size:12px' }, s.name), h('span', { class: 'small muted' }, `(${s.stdRows.length} inj)`)),
            viewStdSets.length > 1 && idx === 0 ? h('button', { type: 'button', class: 'link small', onclick: () => { viewStdSets.slice(1).forEach(o => { S.stdParams[o.id] = { ws: sp.ws, ds: sp.ds }; }); renderParams(); } }, 'Samakan ke semua') : null
          ),
          h('div', { class: 'grid', style: 'grid-template-columns:repeat(2,minmax(0,1fr))' },
            makeBoundInput(sp, 'ws', 'Ws (mg)', { numeric: true, required: true, placeholder: 'Bobot Ws', onUpdate: v => { if (isFdc && activeAn && idx === 0) { activeAn.ws = v; activeAn.stdWs = v; } } }),
            makeDilutionInput(sp, 'ds', 'Ds (mL)', '100 atau 10*10/1', { required: true, onUpdate: v => { if (isFdc && activeAn && idx === 0) activeAn.ds = v; if (!p.defaultDs) p.defaultDs = v; } })
          )
        ));
      });
    }
    return el;
  };

  const renderCalibPanel = () => {
    const cCfg = activeCalibCfg || (p.calib = createDefaultCalibConfig());
    const liveBox = h('div');
    const potNow = computeEffectivePotency(tgt);
    const refreshLive = () => {
      liveBox.innerHTML = '';
      const cr = computeLinearRegression(cCfg, viewStdSets[0] || null, potNow, { useIs: model.isActive });
      if (!cr.valid) {
        liveBox.append(h('div', { class: 'banner warn', style: 'margin-top:8px;font-size:11.5px' }, cr.error || 'Lengkapi minimal 2 level konsentrasi kalibrasi.'));
      } else {
        const sign = cr.b >= 0 ? '+' : '−';
        const rOk = isFinite(cr.r) && cr.r >= (toNum(cCfg.rMin) || 0.999);
        const yOk = cr.forceZero || (isFinite(cr.yIntPct) && cr.yIntPct <= (toNum(cCfg.yIntMax) || 2.0));
        liveBox.append(h('div', { class: 'std-stat-strip', style: 'margin-top:8px' },
          [
            ['Persamaan Regresi', `y = ${fmtSmartNum(cr.a, 4)}x ${sign} ${fmtSmartNum(Math.abs(cr.b), 4)}`, ''],
            ['Korelasi (r)', fmt(cr.r, 4), rOk ? 'var(--ok)' : 'var(--err)'],
            ['Determinasi (R²)', fmt(cr.r2, 4), ''],
            ['%y-intercept', cr.forceZero ? '0,00% (y=ax)' : `${fmt(cr.yIntPct, 2)}%`, yOk ? 'var(--ok)' : 'var(--err)']
          ].map(([lbl, val, clr]) => h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, lbl), h('span', { class: 'val', style: clr ? `color:${clr}` : '' }, val)))
        ));
      }
      if (typeof window._refreshP3Focus === 'function') window._refreshP3Focus();
    };
    const levels = syncCalibLevelsFromStdRows(cCfg, viewStdSets[0] || null, model.isActive);
    const panel = h('div', { class: 'point-box', style: 'margin-top:0' },
      h('div', { class: 'point-head', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
        h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'badge info small' }, 'KALIBRASI'), h('b', { style: 'font-size:12.5px' }, 'Kurva Kalibrasi Linear (y = ax + b)')),
        h('div', { class: 'scenario-pills' },
          [{ id: 'direct_conc', t: 'Konsentrasi Langsung' }, { id: 'ws_ds', t: 'Dari Ws & Ds' }].map(cm => h('button', {
            type: 'button', class: 'scenario-pill' + (cCfg.mode === cm.id ? ' active' : ''),
            onclick: () => { cCfg.mode = cm.id; renderParams(); }
          }, cm.t))
        )
      ),
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-bottom:8px' },
        h('label', { class: 'f' }, 'Satuan Konsentrasi',
          h('select', { onchange: e => { cCfg.unit = e.target.value; renderParams(); } },
            h('option', { value: 'ug/mL', selected: cCfg.unit === 'ug/mL' }, 'µg/mL (ppm)'),
            h('option', { value: 'mg/mL', selected: cCfg.unit === 'mg/mL' }, 'mg/mL')
          )
        ),
        makeBoundInput(cCfg, 'rMin', 'Syarat r min', { numeric: true, placeholder: '0.999', onUpdate: refreshLive }),
        !cCfg.forceZero ? makeBoundInput(cCfg, 'yIntMax', 'Max %y-int (%)', { numeric: true, placeholder: '2.0', onUpdate: refreshLive }) : null
      ),
      h('div', { class: 'row', style: 'gap:14px;flex-wrap:wrap;margin-bottom:8px' },
        h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: !!cCfg.forceZero, onchange: e => { cCfg.forceZero = e.target.checked; renderParams(); } }), 'Paksa melewati titik nol (y = ax)'),
        cCfg.mode === 'direct_conc' ? h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: !!cCfg.concAlreadyPotencyCorrected, onchange: e => { cCfg.concAlreadyPotencyCorrected = e.target.checked; refreshLive(); } }), 'Konsentrasi sudah terkoreksi potensi (%)') : null
      ),
      levels.length ? h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null,
            h('th', { class: 'lft' }, 'Level Standar'), h('th', { class: 'ctr' }, 'n'),
            h('th', null, model.isActive ? 'Mean Rasio' : 'Mean Area'),
            cCfg.mode === 'ws_ds' ? [h('th', null, 'Ws (mg)'), h('th', null, 'Ds')] : h('th', null, `Konsentrasi (${cCfg.unit || 'ug/mL'})`)
          )),
          h('tbody', null, levels.map((lv, i) => h('tr', null,
            h('td', { class: 'lft', style: 'font-weight:600;font-size:12px' }, lv.label || lv.key || `Level ${i + 1}`),
            h('td', { class: 'ctr' }, String(lv.nInj || 0)),
            h('td', null, isFinite(lv.meanResp) ? fmt(lv.meanResp, 4) : '–'),
            cCfg.mode === 'ws_ds'
              ? [
                  h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(lv.ws)) ? ' miss' : ''), style: 'width:90px', placeholder: 'Ws', value: lv.ws ?? '', oninput: e => { lv.ws = e.target.value; e.target.classList.toggle('miss', !isFinite(toNum(e.target.value))); refreshLive(); } })),
                  h('td', null, h('input', { type: 'text', class: 'num' + (!parseDilutionExpr(lv.ds).valid ? ' miss' : ''), style: 'width:110px', placeholder: '100*50/5', value: lv.ds ?? '', oninput: e => { lv.ds = e.target.value; e.target.classList.toggle('miss', !parseDilutionExpr(e.target.value).valid); refreshLive(); } }))
                ]
              : h('td', null, h('input', { type: 'text', inputmode: 'decimal', class: 'num' + (!isFinite(toNum(lv.conc)) ? ' miss' : ''), style: 'width:110px', placeholder: cCfg.unit || 'ug/mL', value: lv.conc ?? '', oninput: e => { lv.conc = e.target.value; e.target.classList.toggle('miss', !isFinite(toNum(e.target.value))); refreshLive(); } }))
          )))
        )
      ) : h('div', { class: 'banner warn', style: 'margin:0' }, 'Belum ada injeksi Standar untuk membangun level kurva kalibrasi.'),
      liveBox
    );
    refreshLive();
    return panel;
  };

  const renderVierordtPanel = () => {
    const v = p.vierordt || (p.vierordt = createDefaultVierordtConfig());
    const matrixBox = h('div');
    const refreshMatrix = () => {
      matrixBox.innerHTML = '';
      const vr = computeVierordtResults(model, p, {});
      const m = vr.vierordtMatrix;
      const valid = m && m.matrixValid;
      matrixBox.append(h('div', { class: 'v-matrix', style: valid ? '' : 'border-color:var(--err-line)' },
        h('div', { style: 'grid-column:1 / -1;display:flex;justify-content:space-between;align-items:center;gap:6px' },
          h('strong', { style: 'font-size:12px' }, m.subMode === 'q_abs' ? 'Rasio Q-Absorbance & Absorptivitas' : 'Matriks Absorptivitas 2×2 (Vierordt)'),
          h('span', { class: 'badge small ' + (valid ? 'ok' : 'err') }, valid ? 'Matriks Valid' : 'Belum Lengkap / Singular')
        ),
        [
          [`aX @ λ1 (${m.lambda1})`, isFinite(m.aX1) ? fmt(m.aX1, 3) : '–'],
          [`aX @ λ2 (${m.lambda2})`, isFinite(m.aX2) ? fmt(m.aX2, 3) : '–'],
          [`aY @ λ1 (${m.lambda1})`, isFinite(m.aY1) ? fmt(m.aY1, 3) : '–'],
          [`aY @ λ2 (${m.lambda2})`, isFinite(m.aY2) ? fmt(m.aY2, 3) : '–'],
          m.subMode === 'q_abs' ? ['qX / qY', (isFinite(m.qX) && isFinite(m.qY)) ? `${fmt(m.qX, 3)} / ${fmt(m.qY, 3)}` : '–'] : ['Determinan', isFinite(m.det) ? fmt(m.det, 2) : '–']
        ].map(([lbl, val]) => h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, lbl), h('span', { class: 'val' }, val)))
      ));
      if (typeof window._refreshP3Focus === 'function') window._refreshP3Focus();
    };
    const compCard = (tag, stObj) => h('div', { class: 'point-box', style: 'margin-top:0' },
      h('div', { class: 'point-head', style: 'margin-bottom:6px' }, h('b', { style: 'font-size:12.5px' }, `Komponen ${tag}: ${stObj.name || tag}`), h('span', { class: 'badge ref small' }, tag)),
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(115px,1fr))' },
        makeBoundInput(stObj, 'name', `Nama ${tag}`, { placeholder: `Zat Aktif ${tag}`, onUpdate: refreshMatrix }),
        makeBoundInput(stObj, 'labelClaim', `L ${tag} (mg)`, { numeric: true, required: true, placeholder: '500', onUpdate: refreshMatrix }),
        makeDilutionInput(stObj, 'duOverride', `Override Du ${tag}`, p.defaultDu ? `Default (${p.defaultDu})` : 'Kosong = ikuti default'),
        v.absSource === 'from_std' ? makeBoundInput(stObj, 'ws', `Ws ${tag} (mg)`, { numeric: true, required: true, placeholder: '50', onUpdate: refreshMatrix }) : null,
        v.absSource === 'from_std' ? makeDilutionInput(stObj, 'ds', `Ds ${tag}`, '100*50/5', { required: true, onUpdate: refreshMatrix }) : null,
        v.absSource === 'from_std' ? makeBoundInput(stObj, 'a1', `Abs λ1 (${v.lambda1})`, { numeric: true, placeholder: 'Auto / manual', onUpdate: refreshMatrix }) : null,
        v.absSource === 'from_std' ? makeBoundInput(stObj, 'a2', `Abs λ2 (${v.lambda2})`, { numeric: true, placeholder: 'Auto / manual', onUpdate: refreshMatrix }) : null
      )
    );
    const panel = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
      h('div', { class: 'point-box', style: 'margin-top:0' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
          h('div', { class: 'scenario-pills' },
            [{ id: 'simultaneous', t: 'Simultaneous (Vierordt)' }, { id: 'q_abs', t: 'Q-Absorbance Ratio' }].map(sm => h('button', { type: 'button', class: 'scenario-pill' + (v.subMode === sm.id ? ' active' : ''), onclick: () => { v.subMode = sm.id; renderParams(); } }, sm.t))
          ),
          h('div', { class: 'scenario-pills' },
            [{ id: 'from_std', t: 'Dari Standar X & Y' }, { id: 'manual_a1pct', t: 'Input Manual A(1%, 1cm)' }].map(as => h('button', { type: 'button', class: 'scenario-pill' + (v.absSource === as.id ? ' active' : ''), onclick: () => { v.absSource = as.id; renderParams(); } }, as.t))
          )
        ),
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(100px,1fr))' },
          makeBoundInput(v, 'lambda1', 'λ1 (nm)', { numeric: true, placeholder: '243', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'lambda2', 'λ2 (nm)', { numeric: true, placeholder: '222', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'pathLength', 'Cuvet b (cm)', { numeric: true, placeholder: '1', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'blank1', 'Blank λ1', { numeric: true, placeholder: '0', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'blank2', 'Blank λ2', { numeric: true, placeholder: '0', onUpdate: refreshMatrix })
        ),
        v.absSource === 'manual_a1pct' ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(4,minmax(0,1fr));margin-top:8px' },
          makeBoundInput(v, 'ax1', 'A(1%,1cm) X @ λ1', { numeric: true, required: true, placeholder: '450', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'ax2', 'A(1%,1cm) X @ λ2', { numeric: true, required: true, placeholder: '120', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'ay1', 'A(1%,1cm) Y @ λ1', { numeric: true, required: true, placeholder: '85', onUpdate: refreshMatrix }),
          makeBoundInput(v, 'ay2', 'A(1%,1cm) Y @ λ2', { numeric: true, required: true, placeholder: '510', onUpdate: refreshMatrix })
        ) : null
      ),
      compCard('X', v.stdX),
      compCard('Y', v.stdY),
      matrixBox
    );
    refreshMatrix();
    return panel;
  };

  const wvCalcGuide = () => {
    const validW = fin(cubu.wvWeights.map(rw => cubu.wvUseTare ? (toNum(rw.gross) - toNum(rw.tare)) : toNum(rw.net))).filter(w => w > 0);
    const wbar = mean(validW);
    return h('div', { class: 'point-box', style: 'margin-top:0' },
      h('div', { class: 'point-head', style: 'margin-bottom:6px' },
        h('b', { style: 'font-size:12.5px' }, 'Ringkasan Weight Variation USP <905>'),
        h('span', { class: 'badge info small' }, `${validW.length}/${cubu.wvWeights.length} unit terisi`)
      ),
      h('div', { class: 'std-stat-strip', style: 'margin:6px 0' },
        h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'Bobot Rata-rata (W̄)'), h('span', { class: 'val' }, isFinite(wbar) ? `${fmt(wbar, 2)} mg` : '–')),
        h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'Assay (A)'), h('span', { class: 'val' }, `${cubu.wvAssayPct || '100.0'}%`)),
        h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'Tahap Uji'), h('span', { class: 'val' }, `Tahap ${cubu.wvStage === '30' ? '2 (n=30)' : '1 (n=10)'}`))
      ),
      h('div', { class: 'p3-formula-pill' }, 'x_i (%) = w_i × A (%) / W̄')
    );
  };

  box.append(h('div', { id: 'p3Sec2', class: 'card review-card is-uks p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:10px;flex-wrap:wrap;gap:8px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'sec-chip uks' }, '2'),
        h('h2', { style: 'margin:0' }, isWv ? 'Parameter Metode & Weight Variation' : (isVierordt ? 'Parameter Metode & UV-Vis 2λ' : (isCalib ? 'Parameter Sediaan & Kurva Kalibrasi' : 'Parameter Hitung & Standar')))
      ),
      h('div', { class: 'mhead-meta' }, calcBadgeEl)
    ),
    isFdc ? h('div', { class: 'subtab-bar', style: 'margin-bottom:10px' },
      p.analytes.map((an, idx) => h('button', { type: 'button', class: 'subtab-pill' + (idx === activeIdx ? ' active' : ''), onclick: () => { S._activeAnalyteIdx = idx; renderParams(); } }, `Analit ${idx + 1}: ${an.name}`))
    ) : null,
    h('div', { class: 'p3-calc-split' },
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(2,minmax(0,1fr));align-content:start' },
        h('div', { style: 'grid-column:1 / -1' },
          h('div', { style: 'font-size:11.5px;color:var(--muted);font-weight:600;margin-bottom:2px' }, 'Mode Modul Uniformity'),
          h('div', { class: 'p3-mode-seg' },
            h('button', { type: 'button', class: isBu ? 'on' : '', onclick: () => { if (!isBu) { cubu.mode = 'BU'; cubu.cuMethod = 'cu_assay'; rebuild(); } } }, 'Blend Uniformity (BU)'),
            h('button', { type: 'button', class: !isBu ? 'on' : '', onclick: () => { if (isBu) { cubu.mode = 'CU'; rebuild(); } } }, 'Content Uniformity (CU)')
          )
        ),
        hasAnyBu ? h('div', { style: 'grid-column:1 / -1' },
          h('div', { style: 'font-size:11.5px;color:var(--muted);font-weight:600;margin-bottom:2px' }, 'Mode Penimbangan Sampel BU'),
          h('div', { class: 'p3-mode-seg' },
            h('button', { type: 'button', class: cubu.buWeighMode === 'vial_tare' ? 'on' : '', onclick: () => { cubu.buWeighMode = 'vial_tare'; renderParams(); } }, 'W(vial+isi) − W(vial kosong)'),
            h('button', { type: 'button', class: cubu.buWeighMode === 'direct_wu' ? 'on' : '', onclick: () => { cubu.buWeighMode = 'direct_wu'; renderParams(); } }, 'Input Langsung Wu (mg)')
          )
        ) : null,
        hasAnyCu || isWv ? h('div', { style: 'grid-column:1 / -1' },
          h('div', { style: 'font-size:11.5px;color:var(--muted);font-weight:600;margin-bottom:2px' }, 'Metode Pengujian CU'),
          h('div', { class: 'p3-mode-seg' },
            h('button', { type: 'button', class: !isWv ? 'on' : '', onclick: () => { if (isWv) { cubu.cuMethod = 'cu_assay'; rebuild(); } } }, 'CU Instrumen (10/30 Unit)'),
            h('button', { type: 'button', class: isWv ? 'on' : '', onclick: () => { if (!isWv) { cubu.cuMethod = 'wv'; rebuild(); } } }, 'Weight Variation (WV)')
          )
        ) : null,
        !isWv ? h('div', { style: 'grid-column:1 / -1' },
          h('div', { style: 'font-size:11.5px;color:var(--muted);font-weight:600;margin-bottom:2px' }, 'Metode Kuantifikasi Instrumen'),
          h('div', { class: 'p3-mode-seg' },
            [{ q: 'ext_1pt', t: '1-Titik Eksternal' }, { q: 'calib_linear', t: 'Kurva Kalibrasi' }, { q: 'vierordt', t: 'UV-Vis 2λ' }].map(qm => h('button', {
              type: 'button', class: quantMode === qm.q ? 'on' : '',
              onclick: () => {
                if (quantMode !== qm.q) {
                  p.quantMode = qm.q === 'ext_1pt' ? 'external_std' : qm.q;
                  p.scenarioHint = qm.q === 'calib_linear' ? 'calib' : (qm.q === 'vierordt' ? 'vierordt' : (p.peakMode !== 'auto' ? p.peakMode : 'auto'));
                  if (qm.q === 'vierordt') p.instrument = 'Spektrofotometer UV-Vis';
                  rebuild();
                }
              }
            }, qm.t))
          )
        ) : null,
        isWv ? h('label', { class: 'f' }, 'Tahap WV (n)',
          h('select', { onchange: e => { cubu.wvStage = e.target.value; ensureCubuCfg(p); renderParams(); } },
            h('option', { value: '10', selected: cubu.wvStage !== '30' }, 'Tahap 1 (10 unit)'),
            h('option', { value: '30', selected: cubu.wvStage === '30' }, 'Tahap 2 (30 unit)')
          )
        ) : null,
        isWv ? makeBoundInput(cubu, 'wvAssayPct', 'Assay (A, %)', { numeric: true, required: true, placeholder: '100,0' }) : null,
        isWv ? h('div', { style: 'grid-column:1 / -1;padding-top:4px' },
          h('label', { class: 'checkline' },
            h('input', { type: 'checkbox', checked: Boolean(cubu.wvUseTare), onchange: e => { cubu.wvUseTare = e.target.checked; renderParams(); } }),
            'Kapsul / Tare Cangkang (W isi+cangkang − W cangkang kosong)'
          )
        ) : null,
        (!isWv && !isVierordt) ? makeBoundInput(isFdc && activeAn ? activeAn : p, 'labelClaim', `L — Klaim${isFdc && activeAn ? ' ' + activeAn.name : ''} (mg/unit)`, {
          numeric: true, required: true, placeholder: 'Misal: 500',
          onUpdate: v => { if (isFdc && activeAn && activeIdx === 0) p.labelClaim = v; }
        }) : null,
        (!isWv && hasAnyBu) ? makeBoundInput(isFdc && activeAn ? activeAn : cubu, isFdc && activeAn ? 'avgWt' : 'buAvgWt', 'Avg. Wt Teoritis BU (mg)', {
          numeric: true, required: true, placeholder: 'Bobot 1 unit/dosis',
          onUpdate: v => { if (isFdc && activeAn && activeIdx === 0) cubu.buAvgWt = v; }
        }) : null,
        (!isWv && isFdc && activeAn) ? makeDilutionInput(activeAn, 'duOverride', `Override Du (${activeAn.name})`, p.defaultDu ? `Ikut Default (${p.defaultDu})` : 'Kosong = ikuti default') : null,
        !isWv ? makeDilutionInput(p, 'defaultDu', isFdc ? 'Du Default Umum (mL)' : 'Pengenceran Sampel Du (mL)', '100 atau 100*5/2', { required: true }) : null
      ),
      isWv ? wvCalcGuide() : (isVierordt ? renderVierordtPanel() : (isCalib ? renderCalibPanel() : renderStdBoxForSingleOrFdc()))
    )
  ));

  // ==================== KARTU 3: PENIMBANGAN / BOBOT (BU / WV / CU UNIT UTUH) ====================
  const formulaNote3 = isWv
    ? 'x_i (%) = (w_i / W̄) × Assay A (%)'
    : (isMixed
      ? 'BU: (Au/As)*(Ws/Wu)*(Du/Ds)*(Avg.Wt/L)*P_eff  |  CU: (Au/As)*(Ws/Ds)*(Du/L)*P_eff'
      : (hasAnyBu ? '%Kadar = (Au / As) × (Ws / Wu) × (Du / Ds) × (Avg.Wt / L) × P_eff' : '%Kadar Unit = (Au / As) × (Ws / Ds) × (Du / L) × P_eff'));

  const card3 = h('div', { id: 'p3Sec3', class: 'card review-card is-sample p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'sec-chip smp' }, '3'),
        h('h2', { style: 'margin:0' }, isWv ? `Bobot Satuan Unit WV (${cubu.wvWeights.length} unit)`
          : (isMixed ? 'Penimbangan BU & Unit Sampel CU'
            : (hasAnyBu ? 'Penimbangan Posisi Mixer (Vial Tare / Wu)' : 'Unit Sampel Content Uniformity (Tanpa Wu)'))),
        (isFdc || isVierordt) ? h('span', { class: 'badge ok small' }, 'Pemakaian Sampel Bersama') : null
      ),
      h('div', { class: 'mhead-meta' },
        h('span', { class: 'badge small info', title: formulaNote3, style: 'cursor:help' }, '? Rumus'),
        (isWv || (hasAnyBu && (model.groups || []).length)) ? h('button', { type: 'button', class: 'btn small', onclick: () => openPasteWeightsModal() }, 'Tempel dari Excel') : null
      )
    )
  );

  if (isWv) {
    card3.append(h('div', { class: 'tblwrap', style: 'margin:0' },
      h('table', { class: 'tbl tbl-compact' },
        h('thead', null, h('tr', null,
          h('th', { class: 'ctr', style: 'width:90px' }, 'Unit'),
          cubu.wvUseTare ? h('th', null, h('span', null, 'Bobot Isi+Cangkang (mg)', h('span', { class: 'p3-req-star' }, '*'))) : null,
          cubu.wvUseTare ? h('th', null, h('span', null, 'Cangkang Kosong (mg)', h('span', { class: 'p3-req-star' }, '*'))) : null,
          h('th', null, cubu.wvUseTare ? 'Bobot Bersih w_i (mg)' : h('span', null, 'Bobot Bersih w_i (mg)', h('span', { class: 'p3-req-star' }, '*')))
        )),
        h('tbody', null, cubu.wvWeights.map((rw, ri) => {
          const calcWvNet = () => { const gg = toNum(rw.gross), tt = toNum(rw.tare); return (isFinite(gg) && isFinite(tt) && gg > tt) ? fmt(gg - tt, 2) : '–'; };
          const netEl = cubu.wvUseTare ? h('b', null, calcWvNet()) : null;
          const gMiss = cubu.wvUseTare && (!isFinite(toNum(rw.gross)) || toNum(rw.gross) <= 0);
          const tMiss = cubu.wvUseTare && (!isFinite(toNum(rw.tare)) || toNum(rw.tare) < 0);
          const nMiss = !cubu.wvUseTare && (!isFinite(toNum(rw.net)) || toNum(rw.net) <= 0);
          return h('tr', null,
            h('td', { class: 'ctr', style: 'font-weight:700' }, `Unit ${ri + 1}`),
            cubu.wvUseTare ? h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num' + (gMiss ? ' miss' : ''), style: 'width:150px', placeholder: 'mg',
              value: rw.gross || '',
              oninput: e => { rw.gross = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v <= 0); if (netEl) netEl.textContent = calcWvNet(); updateFocusBar(); }
            })) : null,
            cubu.wvUseTare ? h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num' + (tMiss ? ' miss' : ''), style: 'width:150px', placeholder: 'mg',
              value: rw.tare || '',
              oninput: e => { rw.tare = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v < 0); if (netEl) netEl.textContent = calcWvNet(); updateFocusBar(); }
            })) : null,
            cubu.wvUseTare ? h('td', { class: 'ctr' }, netEl) : h('td', null, h('input', {
              type: 'text', inputmode: 'decimal', class: 'num' + (nMiss ? ' miss' : ''), style: 'width:160px', placeholder: 'Bobot mg',
              value: rw.net || '',
              oninput: e => { rw.net = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v <= 0); updateFocusBar(); }
            }))
          );
        }))
      )
    ));
  } else if (!(model.groups || []).length) {
    card3.append(h('div', { class: 'banner warn', style: 'margin:0' }, 'Belum ada Kelompok Sampel di Langkah 2.'));
  } else {
    (model.groups || []).forEach(g => {
      const gType = g.groupType || cubu.mode || 'BU';
      const gIsBu = gType === 'BU';
      const reps = (g.points || []).flatMap(pt => pt.reps);
      if (gIsBu) {
        const isAwal = /awal/i.test(g.name);
        const isAkhir = /akhir|final/i.test(g.name);
        card3.append(h('div', { class: 'assay-group-card' + (isAwal ? ' is-core' : (isAkhir ? ' is-coat' : ' is-core')) },
          h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
            h('div', { class: 'row', style: 'gap:6px' },
              h('span', { class: 'badge test' }, 'BU'),
              h('span', { class: 'badge ' + (isAwal ? 'test' : (isAkhir ? 'ref' : 'info')) }, `*${g.name.toUpperCase()}`),
              h('span', { class: 'small muted' }, `${reps.length} posisi mixer`)
            ),
            reps.length > 1 ? h('button', {
              type: 'button', class: 'link small',
              onclick: () => {
                const firstVw = getBuVialObj(reps[0].rowKey);
                if (cubu.buWeighMode === 'vial_tare') {
                  if (!firstVw.gross && !firstVw.tare) return;
                  reps.slice(1).forEach(r => { const v = getBuVialObj(r.rowKey); v.gross = firstVw.gross; v.tare = firstVw.tare; });
                } else {
                  if (!firstVw.wu) return;
                  reps.slice(1).forEach(r => { const v = getBuVialObj(r.rowKey); v.wu = firstVw.wu; });
                }
                renderParams();
              }
            }, 'Samakan dari Posisi 1') : null
          ),
          h('div', { class: 'tblwrap', style: 'margin:0' },
            h('table', { class: 'tbl tbl-compact' },
              h('thead', null, h('tr', null,
                h('th', { class: 'lft' }, 'Posisi Mixer'),
                h('th', { class: 'lft' }, 'Nama Injeksi'),
                !isVierordt ? h('th', null, 'Area') : null,
                cubu.buWeighMode === 'vial_tare' ? h('th', null, h('span', null, 'W vial+isi (mg)', h('span', { class: 'p3-req-star' }, '*'))) : null,
                cubu.buWeighMode === 'vial_tare' ? h('th', null, h('span', null, 'W vial kosong (mg)', h('span', { class: 'p3-req-star' }, '*'))) : null,
                h('th', cubu.buWeighMode === 'vial_tare' ? { class: 'ctr' } : null, cubu.buWeighMode === 'vial_tare' ? 'Wu (mg)' : h('span', null, 'Wu (mg)', h('span', { class: 'p3-req-star' }, '*')))
              )),
              h('tbody', null, reps.map(r => {
                const vw = getBuVialObj(r.rowKey);
                const calcBuWu = () => { const gv = toNum(vw.gross), tv = toNum(vw.tare); return (isFinite(gv) && isFinite(tv) && gv > tv) ? fmt(gv - tv, 2) : '–'; };
                const wuEl = cubu.buWeighMode === 'vial_tare' ? h('b', null, calcBuWu()) : null;
                const gMiss = cubu.buWeighMode === 'vial_tare' && (!isFinite(toNum(vw.gross)) || toNum(vw.gross) <= 0);
                const tMiss = cubu.buWeighMode === 'vial_tare' && (!isFinite(toNum(vw.tare)) || toNum(vw.tare) <= 0);
                const wMiss = cubu.buWeighMode !== 'vial_tare' && (!isFinite(toNum(vw.wu)) || toNum(vw.wu) <= 0);
                return h('tr', null,
                  h('td', { class: 'lft', style: 'font-weight:700' }, r.posKey || r.name),
                  h('td', { class: 'lft small muted' }, r.name),
                  !isVierordt ? h('td', null, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–') : null,
                  cubu.buWeighMode === 'vial_tare' ? h('td', null, h('input', {
                    type: 'text', inputmode: 'decimal', class: 'num' + (gMiss ? ' miss' : ''), style: 'width:130px', placeholder: 'mg',
                    value: vw.gross || '',
                    oninput: e => { vw.gross = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v <= 0); if (wuEl) wuEl.textContent = calcBuWu(); updateFocusBar(); }
                  })) : null,
                  cubu.buWeighMode === 'vial_tare' ? h('td', null, h('input', {
                    type: 'text', inputmode: 'decimal', class: 'num' + (tMiss ? ' miss' : ''), style: 'width:130px', placeholder: 'mg',
                    value: vw.tare || '',
                    oninput: e => { vw.tare = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v <= 0); if (wuEl) wuEl.textContent = calcBuWu(); updateFocusBar(); }
                  })) : null,
                  cubu.buWeighMode === 'vial_tare' ? h('td', { class: 'ctr' }, wuEl) : h('td', null, h('input', {
                    type: 'text', inputmode: 'decimal', class: 'num' + (wMiss ? ' miss' : ''), style: 'width:140px', placeholder: 'Wu (mg)',
                    value: vw.wu || '',
                    oninput: e => { vw.wu = e.target.value; S.repWeights[r.rowKey] = e.target.value; const v = toNum(e.target.value); e.target.classList.toggle('miss', !isFinite(v) || v <= 0); updateFocusBar(); }
                  }))
                );
              }))
            )
          )
        ));
      } else {
        const isCore = /core|inti/i.test(g.name);
        const isCoat = /coat|salut/i.test(g.name);
        const ptId = (g.points && g.points[0]) ? g.points[0].id : `${g.id}::Utama`;
        const pp = getPointParamObj(ptId);
        const effDu = (pp.du && String(pp.du).trim()) ? pp.du : (p.defaultDu || '–');
        const gStore = (S.groupMeta && S.groupMeta[g.id]) || (S.groupMeta[g.id] = {});
        card3.append(h('div', { class: 'assay-group-card' + (isCore ? ' is-core' : (isCoat ? ' is-coat' : ' is-coat')) },
          h('div', { class: 'pd-bar' },
            h('div', { class: 'pd-chips' },
              h('span', { class: 'badge ref' }, 'CU'),
              h('span', { class: 'badge ' + (isCore ? 'test' : (isCoat ? 'ref' : 'info')) }, `*${g.name.toUpperCase()}`),
              h('span', { class: 'badge small ok' }, '✓ Formula Unit Utuh (Tanpa Wu)'),
              h('span', { class: 'small muted' }, `${reps.length} unit · Du = ${effDu} mL`)
            ),
            h('button', { type: 'button', class: 'btn small', onclick: () => { S._expandCuGrp = S._expandCuGrp || {}; S._expandCuGrp[g.id] = !S._expandCuGrp[g.id]; renderParams(); } }, (S._expandCuGrp && S._expandCuGrp[g.id]) ? 'Tutup ▴' : 'Override Du / L ▾')
          ),
          (S._expandCuGrp && S._expandCuGrp[g.id]) ? h('div', { class: 'grp-meta-strip', style: 'margin-top:8px;margin-bottom:0' },
            makeDilutionInput(pp, 'du', `Override Du (${g.name})`, p.defaultDu ? `Ikut Default (${p.defaultDu})` : '100'),
            makeBoundInput(gStore, 'labelClaimOverride', 'Override L (mg)', { numeric: true, placeholder: p.labelClaim || 'Ikut L utama' })
          ) : null
        ));
      }
    });
  }
  box.append(card3);

  // ==================== KARTU 4: KRITERIA BU / USP <905> AV & ATURAN SST (COLLAPSIBLE ALA ASSAY, TANPA PRESET) ====================
  const critSummaryParts = [];
  if (hasAnyBu) {
    const bc = cubu.buCrit;
    if (bc.useSd !== false) critSummaryParts.push(`BU SD ≤ ${bc.sdMax || '3.0'}%`);
    if (bc.useRsd !== false) critSummaryParts.push(`BU %RSD ≤ ${bc.rsdMax || '5.0'}%`);
    if (bc.useMean !== false) critSummaryParts.push(`BU Mean ${bc.meanMin || '90.0'}–${bc.meanMax || '110.0'}%`);
    if (bc.useIndiv) critSummaryParts.push(`BU Indiv ${bc.indivMin || '85.0'}–${bc.indivMax || '115.0'}%`);
  }
  if (hasAnyCu || isWv) {
    critSummaryParts.push(`CU Target T = ${cubu.cuTargetT || '100.0'}%`, `L1 = ${cubu.cuL1 || '15.0'}`, `L2 = ${cubu.cuL2 || '25.0'}`, `Spec ${cubu.cuLowerSpec || '90.0'}–${cubu.cuUpperSpec || '110.0'}%`);
  }
  if (!isWv && !isVierordt) {
    ensureSstRules(p).forEach(r => critSummaryParts.push(formatSstRuleShort(r)));
  }

  const sstRules = (!isWv && !isVierordt) ? ensureSstRules(p) : [];
  const card4 = h('div', { id: 'p3Sec4', class: 'card review-card is-crit p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:8px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'sec-chip crt' }, '4'),
        h('h2', { style: 'margin:0' }, isMixed ? 'Kriteria Blend Uniformity, USP <905> AV & SST'
          : (hasAnyBu ? 'Kriteria Blend Uniformity & SST' : (isWv ? 'Kriteria USP <905> Acceptance Value' : 'Kriteria USP <905> Acceptance Value & SST')))
      ),
      h('button', { type: 'button', class: 'btn small', onclick: () => { S._critExpanded = !S._critExpanded; renderParams(); } }, S._critExpanded ? 'Lipat Detail ▴' : 'Ubah Kriteria ▾')
    ),
    h('div', { class: 'pd-bar' },
      h('div', { class: 'pd-chips' }, critSummaryParts.map(t => h('span', { class: 'badge info small' }, t)))
    ),
    S._critExpanded ? h('div', { style: 'margin-top:10px' },
      hasAnyBu ? h('div', { style: 'margin-bottom:10px' },
        isMixed ? h('div', { style: 'font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:6px' }, 'Kriteria Blend Uniformity (BU)') : null,
        h('div', { class: 'bu-crit-grid' },
          h('div', { class: 'bu-crit-card' },
            h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useSd !== false, onchange: e => { cubu.buCrit.useSd = e.target.checked; renderParams(); } }), h('b', null, 'Cek SD Maks (%)')),
            h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.sdMax || '3.0', oninput: e => { cubu.buCrit.sdMax = e.target.value; } })
          ),
          h('div', { class: 'bu-crit-card' },
            h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useRsd !== false, onchange: e => { cubu.buCrit.useRsd = e.target.checked; renderParams(); } }), h('b', null, 'Cek %RSD Maks (%)')),
            h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.rsdMax || '5.0', oninput: e => { cubu.buCrit.rsdMax = e.target.value; } })
          ),
          h('div', { class: 'bu-crit-card' },
            h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: cubu.buCrit.useMean !== false, onchange: e => { cubu.buCrit.useMean = e.target.checked; renderParams(); } }), h('b', null, 'Rentang Mean (%)')),
            h('div', { class: 'bu-crit-row' },
              h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.meanMin || '90.0', oninput: e => { cubu.buCrit.meanMin = e.target.value; } }),
              h('span', { class: 'small muted' }, '–'),
              h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.meanMax || '110.0', oninput: e => { cubu.buCrit.meanMax = e.target.value; } })
            )
          ),
          h('div', { class: 'bu-crit-card' },
            h('label', { class: 'checkline' }, h('input', { type: 'checkbox', checked: Boolean(cubu.buCrit.useIndiv), onchange: e => { cubu.buCrit.useIndiv = e.target.checked; renderParams(); } }), h('b', null, 'Cek Individu (%)')),
            h('div', { class: 'bu-crit-row' },
              h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.indivMin || '85.0', oninput: e => { cubu.buCrit.indivMin = e.target.value; } }),
              h('span', { class: 'small muted' }, '–'),
              h('input', { type: 'text', inputmode: 'decimal', value: cubu.buCrit.indivMax || '115.0', oninput: e => { cubu.buCrit.indivMax = e.target.value; } })
            )
          )
        )
      ) : null,
      (hasAnyCu || isWv) ? h('div', { style: 'margin-bottom:10px' },
        isMixed ? h('div', { style: 'font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:6px;padding-top:8px;border-top:1px dashed var(--line)' }, 'Kriteria Content Uniformity USP <905> (CU)') : null,
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(140px,1fr))' },
          makeBoundInput(cubu, 'cuTargetT', 'Target T (%)', { numeric: true, placeholder: '100.0' }),
          makeBoundInput(cubu, 'cuL1', 'Batas L1 (AV Maks)', { numeric: true, placeholder: '15.0' }),
          makeBoundInput(cubu, 'cuL2', 'Batas L2 (%)', { numeric: true, placeholder: '25.0' }),
          makeBoundInput(cubu, 'cuLowerSpec', 'Lower Limit (%)', { numeric: true, placeholder: '90.0' }),
          makeBoundInput(cubu, 'cuUpperSpec', 'Upper Limit (%)', { numeric: true, placeholder: '110.0' })
        )
      ) : null,
      (!isWv && !isVierordt) ? h('div', { style: 'padding-top:10px;border-top:1px dashed var(--line)' },
        h('div', { class: 'mhead', style: 'margin-bottom:6px' },
          h('b', { style: 'font-size:12px' }, `Syarat Kesesuaian Sistem / SST (${sstRules.length})`),
          h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
            h('button', { type: 'button', class: 'btn small', onclick: () => { p.sstRules = ensureSstRules(p); p.sstRules.push(makeSstRule({ source: (model.uksSets && model.uksSets.length) ? 'uks' : 'std', param: 'res', op: 'min', min: '2.0', max: '' })); renderParams(); } }, '+ Resolution (Rs)'),
            h('button', { type: 'button', class: 'btn small', onclick: () => { p.sstRules = ensureSstRules(p); p.sstRules.push(makeSstRule({ source: (model.uksSets && model.uksSets.length) ? 'uks' : 'std', param: 'pv', op: 'min', min: '1.5', max: '' })); renderParams(); } }, '+ p/v'),
            h('button', { type: 'button', class: 'btn small primary', onclick: () => { p.sstRules = ensureSstRules(p); p.sstRules.push(makeSstRule({ source: (model.uksSets && model.uksSets.length) ? 'uks' : 'std', param: 'tail' })); renderParams(); } }, '+ Tambah Syarat SST')
          )
        ),
        h('div', { class: 'tblwrap', style: 'margin:0' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null,
              h('th', { class: 'lft', style: 'width:140px' }, 'Sumber Larutan'),
              h('th', { class: 'lft' }, 'Filter Senyawa'),
              h('th', { class: 'lft', style: 'width:165px' }, 'Parameter SST'),
              h('th', { class: 'lft', style: 'width:105px' }, 'Syarat'),
              h('th', { class: 'lft', style: 'width:155px' }, 'Batas'),
              h('th', { class: 'lft', style: 'width:90px' }, 'Hasil'),
              h('th', { class: 'ctr', style: 'width:40px' }, 'Hapus')
            )),
            h('tbody', null, sstRules.map((r, rIdx) => {
              const needManualVal = r.source === 'manual' || r.param === 'custom' || r.param === 'pv' || r.param === 'rrt';
              return h('tr', null,
                h('td', { class: 'lft' }, h('select', { style: 'font-size:12px;padding:4px 6px;width:100%', onchange: e => { r.source = e.target.value; renderParams(); } },
                  h('option', { value: 'std', selected: r.source === 'std' }, 'Standar (*STANDAR)'),
                  h('option', { value: 'uks', selected: r.source === 'uks' }, 'UKS (*UKS)'),
                  h('option', { value: 'manual', selected: r.source === 'manual' }, 'Input Manual')
                )),
                h('td', { class: 'lft' }, h('input', { type: 'text', class: 'txt-in', style: 'font-size:12px', placeholder: r.source === 'manual' ? 'Label komponen' : 'Semua (opsional)', value: r.sourceMatch || '', oninput: e => { r.sourceMatch = e.target.value; } })),
                h('td', { class: 'lft' }, h('select', { style: 'font-size:12px;padding:4px 6px;width:100%', onchange: e => { r.param = e.target.value; const m = SST_PARAM_META[r.param] || SST_PARAM_META.custom; r.op = m.defaultOp; r.min = m.defaultMin; r.max = m.defaultMax; renderParams(); } },
                  Object.entries(SST_PARAM_META).map(([k, m]) => h('option', { value: k, selected: r.param === k }, m.label))
                )),
                h('td', { class: 'lft' }, h('select', { style: 'font-size:12px;padding:4px 6px;width:100%', onchange: e => { r.op = e.target.value; renderParams(); } },
                  h('option', { value: 'max', selected: r.op === 'max' }, 'NMT (≤)'),
                  h('option', { value: 'min', selected: r.op === 'min' }, 'NLT (≥)'),
                  h('option', { value: 'range', selected: r.op === 'range' }, 'Rentang')
                )),
                h('td', { class: 'lft' }, h('div', { class: 'row', style: 'gap:4px;flex-wrap:nowrap' },
                  (r.op === 'min' || r.op === 'range') ? h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:66px', placeholder: 'Min', value: r.min ?? '', oninput: e => { r.min = e.target.value; } }) : null,
                  r.op === 'range' ? h('span', { class: 'small muted' }, '–') : null,
                  (r.op === 'max' || r.op === 'range') ? h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:66px', placeholder: 'Max', value: r.max ?? '', oninput: e => { r.max = e.target.value; } }) : null
                )),
                h('td', { class: 'lft' }, needManualVal
                  ? h('input', { type: 'text', inputmode: 'decimal', class: 'num', style: 'width:76px', placeholder: 'Nilai', value: r.manualVal ?? '', oninput: e => { r.manualVal = e.target.value; } })
                  : h('span', { class: 'small muted' }, 'Otomatis')),
                h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'file-del-btn', title: 'Hapus', onclick: () => { p.sstRules.splice(rIdx, 1); renderParams(); } }, '×'))
              );
            }))
          )
        )
      ) : null
    ) : null
  );
  box.append(card4);
  updateFocusBar();
}

// ==================== STEP 4: CHARTS (BU 3+3+3+1 TAPERED HEATMAP / CU USP <905> DISTRIBUTION) & HASIL ====================
const BU_HEATMAP_OUTLINE = [
  [70, 12], [450, 12], [450, 124], [442, 156], [404, 186],
  [366, 218], [316, 246], [204, 246], [154, 218], [116, 186],
  [78, 156], [70, 124]
];

const BU_HEATMAP_CELLS = [
  { key: 'Atas Kiri',       pts: [[70, 12], [196, 12], [196, 68], [70, 68]],                           tx: 133, ty: 40 },
  { key: 'Atas Tengah',     pts: [[196, 12], [324, 12], [324, 68], [196, 68]],                         tx: 260, ty: 40 },
  { key: 'Atas Kanan',      pts: [[324, 12], [450, 12], [450, 68], [324, 68]],                         tx: 387, ty: 40 },
  { key: 'Tengah Kiri',     pts: [[70, 68], [196, 68], [196, 124], [70, 124]],                         tx: 133, ty: 96 },
  { key: 'Tengah Tengah 1', pts: [[196, 68], [324, 68], [324, 124], [196, 124]],                       tx: 260, ty: 96 },
  { key: 'Tengah Kanan',    pts: [[324, 68], [450, 68], [450, 124], [324, 124]],                       tx: 387, ty: 96 },
  { key: 'Bawah Kiri',      pts: [[70, 124], [196, 124], [196, 186], [116, 186], [78, 156]],           tx: 142, ty: 155 },
  { key: 'Tengah Tengah 2', pts: [[196, 124], [324, 124], [324, 186], [196, 186]],                     tx: 260, ty: 155 },
  { key: 'Bawah Kanan',     pts: [[324, 124], [450, 124], [442, 156], [404, 186], [324, 186]],         tx: 378, ty: 155 },
  { key: 'Bawah Tengah',    pts: [[116, 186], [404, 186], [366, 218], [316, 246], [204, 246], [154, 218]], tx: 260, ty: 215 }
];

function buildAssaySvgChart(ar, groupIdx = 0) {
  const gr = (ar.groupResults && (ar.groupResults[groupIdx] || ar.groupResults[0])) || null;
  const gIsBu = (gr?.groupType || ar.cubuMode) === 'BU';
  if (gIsBu) {
    const W = 520, H = 286;
    const cells = gr ? gr.unitCells : [];
    const crit = S.params?.cubu?.buCrit || {};
    const lo = crit.useIndiv ? (toNum(crit.indivMin) || 85) : (toNum(crit.meanMin) || 90);
    const hi = crit.useIndiv ? (toNum(crit.indivMax) || 115) : (toNum(crit.meanMax) || 110);
    const colorOf = v => !isFinite(v) ? { fill: '#f8fafc', stroke: '#cbd5e1', txt: '#64748b' }
      : (v >= lo && v <= hi ? { fill: '#dcfce7', stroke: '#86efac', txt: '#14532d' } : { fill: '#fee2e2', stroke: '#fca5a5', txt: '#7f1d1d' });

    const toPts = arr => arr.map(pt => pt.join(',')).join(' ');
    let polys = '';
    BU_HEATMAP_CELLS.forEach(cell => {
      const hit = cells.find(c => String(c.posKey || '').trim().toLowerCase() === cell.key.toLowerCase());
      const v = hit?.pctKadar;
      const st = colorOf(v);
      const valTxt = isFinite(v) ? `${fmt(v, 1)}%` : '–';
      polys += `<g>
        <title>${escHtml(cell.key)}: ${valTxt}</title>
        <polygon points="${toPts(cell.pts)}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="1" stroke-linejoin="round"/>
        <text x="${cell.tx}" y="${cell.ty - 5}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1e293b">${escHtml(cell.key)}</text>
        <text x="${cell.tx}" y="${cell.ty + 13}" text-anchor="middle" font-size="13.5" font-weight="800" fill="${st.txt}">${valTxt}</text>
      </g>`;
    });

    const outline = `<polygon points="${toPts(BU_HEATMAP_OUTLINE)}" fill="none" stroke="#475569" stroke-width="1.8" stroke-linejoin="round"/>`;
    const legend = `<g transform="translate(0, 264)" font-size="10.5" font-weight="600" fill="#334155">
      <rect x="82" y="0" width="12" height="12" rx="2" fill="#dcfce7" stroke="#16a34a" stroke-width="1"/>
      <text x="99" y="10">Memenuhi (${fmt(lo, 0)}–${fmt(hi, 0)}%)</text>
      <rect x="234" y="0" width="12" height="12" rx="2" fill="#fee2e2" stroke="#dc2626" stroke-width="1"/>
      <text x="251" y="10">Di Luar Batas</text>
      <rect x="346" y="0" width="12" height="12" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="1"/>
      <text x="363" y="10">Kosong</text>
    </g>`;

    return `<svg class="chart" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Heatmap Posisi Mixer BU">${polys}${outline}${legend}</svg>`;
  }

  // CU / WV USP <905> Distribution Plot (Mean, 100%, L2 Zone & Outliers)
  const W = 560, H = 205, padL = 44, padR = 20, padT = 20, padB = 30;
  const pW = W - padL - padR, pH = H - padT - padB;
  const cells = gr ? gr.unitCells : [];
  const av = gr?.avRes || ar.avRes || {};
  const vals = fin(cells.map(c => c.pctKadar));
  if (!vals.length) {
    return `<div style="padding:36px 14px;text-align:center;color:var(--muted);font-size:12.5px">Grafik distribusi unit % Kadar akan tampil otomatis setelah data injeksi / bobot terisi lengkap.</div>`;
  }
  const minAllowed = isFinite(av.minAllowed) ? av.minAllowed : 75;
  const maxAllowed = isFinite(av.maxAllowed) ? av.maxAllowed : 125;
  const minY = Math.floor(Math.min(82, minAllowed - 3, ...vals.map(v => v - 3)));
  const maxY = Math.ceil(Math.max(118, maxAllowed + 3, ...vals.map(v => v + 3)));
  const yOf = v => padT + pH - ((Math.max(minY, Math.min(maxY, v)) - minY) / Math.max(1, maxY - minY)) * pH;

  let svg = '';
  const yTopL2 = yOf(maxAllowed), yBotL2 = yOf(minAllowed);
  svg += `<rect x="${padL}" y="${yTopL2.toFixed(1)}" width="${pW}" height="${Math.max(1, yBotL2 - yTopL2).toFixed(1)}" fill="#16a34a" fill-opacity="0.06"/>`;
  [minAllowed, 85, 100, 115, maxAllowed].filter((v, i, a) => isFinite(v) && a.indexOf(v) === i).forEach(yv => {
    const yy = yOf(yv);
    const isL2 = (yv === minAllowed || yv === maxAllowed);
    const stroke = isL2 ? '#dc2626' : (yv === 100 ? '#64748b' : '#cbd5e1');
    svg += `<line x1="${padL}" y1="${yy.toFixed(1)}" x2="${W - padR}" y2="${yy.toFixed(1)}" stroke="${stroke}" stroke-opacity="${isL2 ? '0.55' : '0.7'}" stroke-dasharray="${(yv === 100 || isL2) ? '4 3' : ''}"/>`;
    svg += `<text x="${padL - 5}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="${isL2 ? '#dc2626' : '#64748b'}" font-weight="${isL2 ? '700' : '400'}">${fmtSmartNum(yv, 1)}%</text>`;
  });
  if (isFinite(av.mean)) {
    const ym = yOf(av.mean);
    svg += `<line x1="${padL}" y1="${ym.toFixed(1)}" x2="${W - padR}" y2="${ym.toFixed(1)}" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="6 3"/>`;
  }
  cells.forEach((c, i) => {
    if (!isFinite(c.pctKadar)) return;
    const x = padL + ((i + 0.5) / Math.max(1, cells.length)) * pW;
    const y = yOf(c.pctKadar);
    const isOut = av.outlierIndices && av.outlierIndices.includes(i);
    svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cells.length > 15 ? 3.6 : 4.6}" fill="${isOut ? '#dc2626' : '#1d4ed8'}" stroke="#fff" stroke-width="1.4"><title>Unit ${c.unitNo}: ${fmt(c.pctKadar, 1)}%</title></circle>`;
    if (cells.length <= 15 || i % 2 === 0) {
      svg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="8" fill="#475569">${c.unitNo}</text>`;
    }
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grafik Distribusi Unit CU">${svg}</svg>`;
}

function drawAssayCanvasChart(ar, W = 620, H = 250, groupIdx = 0) {
  if (typeof document === 'undefined') return '';
  const cvs = document.createElement('canvas');
  cvs.width = W * 2; cvs.height = H * 2;
  const ctx = cvs.getContext && cvs.getContext('2d');
  if (!ctx) return '';
  ctx.scale(2, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  const gr = (ar.groupResults && (ar.groupResults[groupIdx] || ar.groupResults[0])) || null;
  const gIsBu = (gr?.groupType || ar.cubuMode) === 'BU';
  const cells = gr ? gr.unitCells : [];

  if (gIsBu) {
    const VW = 520, VH = 258;
    const scale = Math.min(W / VW, H / VH);
    const offX = (W - VW * scale) / 2;
    const offY = (H - VH * scale) / 2;
    const crit = S.params?.cubu?.buCrit || {};
    const lo = crit.useIndiv ? (toNum(crit.indivMin) || 85) : (toNum(crit.meanMin) || 90);
    const hi = crit.useIndiv ? (toNum(crit.indivMax) || 115) : (toNum(crit.meanMax) || 110);

    const tracePoly = pts => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.closePath();
    };

    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    BU_HEATMAP_CELLS.forEach(cell => {
      const hit = cells.find(c => String(c.posKey || '').trim().toLowerCase() === cell.key.toLowerCase());
      const v = hit?.pctKadar;
      const ok = isFinite(v) && v >= lo && v <= hi;
      ctx.fillStyle = !isFinite(v) ? '#f8fafc' : (ok ? '#dcfce7' : '#fee2e2');
      ctx.strokeStyle = !isFinite(v) ? '#94a3b8' : (ok ? '#16a34a' : '#dc2626');
      ctx.lineWidth = 1.4;
      tracePoly(cell.pts); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155'; ctx.font = 'bold 9.5px sans-serif'; ctx.fillText(cell.key, cell.tx, cell.ty - 5);
      ctx.fillStyle = !isFinite(v) ? '#64748b' : (ok ? '#14532d' : '#7f1d1d');
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(isFinite(v) ? fmt(v, 1) + '%' : '–', cell.tx, cell.ty + 13);
    });

    ctx.strokeStyle = 'rgba(100,116,139,0.45)'; ctx.lineWidth = 1.2;
    [[196, 12, 196, 186], [324, 12, 324, 186], [70, 68, 450, 68], [70, 124, 450, 124], [116, 186, 404, 186]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
    tracePoly(BU_HEATMAP_OUTLINE); ctx.stroke();

    ctx.restore();
    return cvs.toDataURL('image/png');
  }

  ctx.fillStyle = '#1e293b'; ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`Distribusi Unit ${gr?.group?.name || 'Content Uniformity'}`, 14, 18);
  if (cells.length) {
    const padL = 44, padR = 16, padT = 28, padB = 26, pW = W - padL - padR, pH = H - padT - padB;
    const vals = fin(cells.map(c => c.pctKadar));
    const minY = Math.min(75, ...(vals.length ? vals : [85])) - 3, maxY = Math.max(125, ...(vals.length ? vals : [115])) + 3;
    const yOf = v => padT + pH - ((Math.max(minY, Math.min(maxY, v)) - minY) / Math.max(1, maxY - minY)) * pH;
    ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(padL, yOf(100)); ctx.lineTo(W - padR, yOf(100)); ctx.stroke();
    cells.forEach((c, i) => {
      if (!isFinite(c.pctKadar)) return;
      const x = padL + ((i + 0.5) / cells.length) * pW, y = yOf(c.pctKadar);
      ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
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
  const isBu = cubu.mode === 'BU';
  const isWv = !isBu && cubu.cuMethod === 'wv';
  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  const isMultiAnalyte = Boolean(res.isFdc || res.isVierordt || analyteList.length > 1);
  const activeIdx = Math.min(S._activeP4AnalyteIdx || 0, analyteList.length - 1);
  const ar = analyteList[activeIdx] || res;

  // 1. Action Toolbar (.row.p4-actions persis Assay)
  box.append(h('div', { class: 'row p4-actions', style: 'justify-content:space-between;margin-bottom:12px;flex-wrap:wrap' },
    h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'btn primary small', onclick: () => exportPDF() }, 'Unduh Laporan (PDF)'),
      h('button', { type: 'button', class: 'btn small', onclick: () => printReportWindow() }, 'Pratinjau Cetak (Print)'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { const b = new Blob(['\uFEFF' + buildDelimitedExport(',')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `BU_CU_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.csv`; a.click(); } }, 'Unduh CSV Hasil'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(buildDelimitedExport('\t')); } }, 'Salin sebagai Tabel (TSV)')
    ),
    h('span', { class: 'small muted' }, APP_VERSION)
  ));

  // 2. Missing Params Warning Banner
  if (res.missingParams && res.missingParams.length) {
    box.append(h('div', { class: 'banner warn' },
      h('b', null, 'Parameter Belum Lengkap: '),
      res.missingParams.slice(0, 7).join(' · ') + (res.missingParams.length > 7 ? ` (+${res.missingParams.length - 7} lainnya)` : ''),
      ' — ',
      h('button', { type: 'button', class: 'link', onclick: () => go(3) }, 'Lengkapi di Langkah 3 →')
    ));
  }

  // 3. Multi-Analyte Executive Overview & Sub-tabs
  if (isMultiAnalyte) {
    const ovCls = res.overallStatus === 'pass' ? 'ok' : (res.overallStatus === 'fail' ? 'err' : 'warn');
    box.append(h('div', { class: 'card', style: 'margin-bottom:12px;padding:12px 16px' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
        h('strong', { style: 'font-size:12.5px' }, res.isVierordt ? 'Ringkasan Multi-Komponen UV-Vis 2λ' : `Ringkasan Multi-Analit FDC (${analyteList.length} Zat Aktif)`),
        h('span', { class: 'badge ' + ovCls }, res.overallStatus === 'pass' ? 'Semua MS' : (res.overallStatus === 'fail' ? 'Ada TMS' : 'Belum Lengkap'))
      ),
      h('div', { class: 'subtab-bar', style: 'margin-bottom:8px' },
        analyteList.map((a, idx) => h('button', {
          type: 'button', class: 'subtab-pill' + (activeIdx === idx ? ' active' : ''),
          onclick: () => { S._activeP4AnalyteIdx = idx; renderResults(); }
        }, `${a.analyteName} `, h('span', { class: 'badge small ' + (a.overallStatus === 'pass' ? 'ok' : (a.overallStatus === 'fail' ? 'err' : 'warn')), style: 'margin-left:4px' }, isFinite(a.overallMean) ? `${fmt(a.overallMean, 1)}%` : '–')))
      )
    ));
  }

  // Shared helpers
  const sstAllRows = (ar.criteriaRows || []).filter(c => !c.kind.startsWith('bu_') && !c.kind.startsWith('cu_'));
  const listStatusCls = list => !list || !list.length ? 'warn' : (list.some(c => c.pass === false) ? 'err' : (list.every(c => c.pass === true) ? 'ok' : 'warn'));
  const makeSummaryPill = (label, list) => {
    if (!list.length) return null;
    const passCnt = list.filter(c => c.pass === true).length;
    const failCnt = list.filter(c => c.pass === false).length;
    const cls = failCnt > 0 ? 'err' : (passCnt === list.length ? 'ok' : 'warn');
    return h('span', { class: 'badge ' + cls }, `${label}: ${passCnt}/${list.length} MS`);
  };
  const makeStatusBadge = pass => pass === true
    ? h('span', { class: 'badge ok' }, '✓ Memenuhi Syarat')
    : (pass === false ? h('span', { class: 'badge err' }, '✕ Tidak Memenuhi Syarat') : h('span', { class: 'badge warn' }, 'Belum Lengkap'));

  const buildCriteriaTable = (rows, showSep) => {
    const cTbody = h('tbody');
    let ci = 0, seenMain = false;
    while (ci < rows.length) {
      const curGrp = rows[ci].componentGroup || rows[ci].component || '';
      let span = 1;
      while (curGrp && ci + span < rows.length && (rows[ci + span].componentGroup || '') === curGrp && !rows[ci + span].component) span++;
      for (let k = 0; k < span; k++) {
        const cr = rows[ci + k];
        const isSep = showSep && !seenMain && (cr.kind.startsWith('bu_') || cr.kind.startsWith('cu_')) && ci > 0;
        if (isSep) seenMain = true;
        const tr = h('tr', { class: isSep ? 'crit-sep' : '' });
        if (k === 0) tr.append(h('td', { rowSpan: span, class: span > 1 ? 'merged-cell lft' : 'lft', style: 'font-weight:700' }, curGrp));
        tr.append(
          h('td', { class: 'lft' }, cr.parameter),
          h('td', { class: 'ctr crit-val ' + (cr.pass === false ? 'bad' : (cr.pass === true ? 'ok-cell' : '')) }, cr.resultText),
          h('td', { class: 'ctr' }, cr.criteriaText),
          h('td', { class: 'ctr' }, makeStatusBadge(cr.pass))
        );
        cTbody.append(tr);
      }
      ci += span;
    }
    return h('div', { class: 'tblwrap', style: 'margin:0' },
      h('table', { class: 'tbl tbl-compact tbl-crit' },
        h('colgroup', null, h('col', { style: 'width:24%' }), h('col', { style: 'width:26%' }), h('col', { style: 'width:18%' }), h('col', { style: 'width:15%' }), h('col', { style: 'width:17%' })),
        h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Komponen'), h('th', { class: 'lft' }, 'Parameter'), h('th', { class: 'ctr' }, 'Hasil'), h('th', { class: 'ctr' }, 'Kriteria Penerimaan'), h('th', { class: 'ctr' }, 'Kesimpulan'))),
        cTbody
      )
    );
  };

  // 4. Executive Hero Grid (.p4-hero-grid persis Assay)
  const chartGroupIdx = Math.min(S._p4ChartGroupIdx || 0, Math.max(0, (ar.groupResults || []).length - 1));
  const chartGr = ar.groupResults?.[chartGroupIdx] || ar.groupResults?.[0];
  const chartType = chartGr?.groupType || ar.cubuMode || cubu.mode || 'BU';
  const chartIsBu = chartType === 'BU';
  const heroAv = chartGr?.avRes || ar.avRes;
  const heroBu = chartGr?.buRes || ar.buRes;
  const heroPass = chartIsBu ? heroBu?.pass : heroAv?.pass;
  const heroPassCls = heroPass === true ? 'ok' : (heroPass === false ? 'err' : 'warn');
  const passCls = ar.overallStatus === 'pass' ? 'ok' : (ar.overallStatus === 'fail' ? 'err' : 'warn');
  const heroHeadline = chartIsBu
    ? (heroBu?.pass === true ? 'MEMENUHI SYARAT BU' : (heroBu?.pass === false ? 'TIDAK MEMENUHI BU' : 'MENUNGGU KELENGKAPAN DATA'))
    : (heroAv?.pass === true ? 'MEMENUHI SYARAT' : (heroAv?.pass === false ? (heroAv.nextStep ? 'LANJUT TAHAP 2 (n=30)' : 'TIDAK MEMENUHI SYARAT') : 'MENUNGGU KELENGKAPAN DATA'));
  const prodHeader = (p.sampleName || 'Produk Uji') + (p.sampleBatch ? ` (${p.sampleBatch})` : '');

  box.append(h('div', { class: 'p4-hero-grid' },
    h('div', { class: 'f2-box ' + (ar.isMixedBuCu ? heroPassCls : passCls) },
      h('div', null,
        h('div', { style: 'font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--muted);margin-bottom:2px' },
          chartIsBu ? 'Evaluasi Blend Uniformity (BU)' : (isWv ? 'Evaluasi Weight Variation USP <905>' : 'Evaluasi Content Uniformity USP <905>')),
        h('div', { class: 'f2-score-val' }, heroHeadline),
        h('div', { class: 'small muted', style: 'margin-top:2px' }, prodHeader + (chartGr ? ` · ${chartGr.group.name}` : '')),
        !chartIsBu && heroAv?.nextStep ? h('div', { class: 'small', style: 'color:var(--warn);font-weight:600;margin-top:4px' }, heroAv.nextStep) : null,
        h('div', { class: 'p4-kpi-strip' },
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, 'Rata-rata (X̄)'), h('div', { class: 'k-val' }, isFinite(chartGr ? (chartIsBu ? chartGr.buRes?.avg : chartGr.avRes?.mean) : ar.overallMean) ? `${fmt(chartGr ? (chartIsBu ? chartGr.buRes?.avg : chartGr.avRes?.mean) : ar.overallMean, 2)}%` : '–')),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, chartIsBu ? 'SD (% Kadar)' : 'Nilai AV USP'), h('div', { class: `k-val ${ar.isMixedBuCu ? heroPassCls : passCls}` }, chartIsBu ? (isFinite(heroBu?.sd) ? `${fmt(heroBu.sd, 2)}%` : '–') : (isFinite(heroAv?.avRounded) ? fmt(heroAv.avRounded, 1) : '–'))),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, '%RSD'), h('div', { class: 'k-val' }, isFinite(chartGr ? (chartIsBu ? chartGr.buRes?.rsd : chartGr.avRes?.rsd) : ar.overallRsd) ? `${fmt(chartGr ? (chartIsBu ? chartGr.buRes?.rsd : chartGr.avRes?.rsd) : ar.overallRsd, 2)}%` : '–'))
        ),
        (!chartIsBu && heroAv?.valid) ? h('div', { class: 'av-breakdown-box' },
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, 'M (Referensi)'), h('div', { class: 'v-num' }, fmt(heroAv.M, 2))),
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, 'k (Konstanta)'), h('div', { class: 'v-num' }, fmt(heroAv.k, 1))),
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, '|M − X̄| + k·s'), h('div', { class: 'v-num' }, `${fmt(heroAv.avRaw, 2)} → ${fmt(heroAv.avRounded, 1)}`)),
          h('div', { class: 'av-var-pill' }, h('div', { class: 'v-lbl' }, 'Rentang L2'), h('div', { class: 'v-num' }, `${fmt(heroAv.minAllowed, 1)}–${fmt(heroAv.maxAllowed, 1)}%`))
        ) : null,
        (ar.groupResults || []).length > 1 ? h('div', { style: 'display:flex;flex-direction:column;gap:4px;margin-top:8px' },
          ar.groupResults.map((gr, gi) => {
            const gIsBu = (gr.groupType || ar.cubuMode) === 'BU';
            return h('div', {
              style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 8px;border-radius:6px;background:var(--surface);border:1px solid ' + (chartGroupIdx === gi ? 'var(--accent)' : 'var(--line)') + ';font-size:11.5px;cursor:pointer',
              onclick: () => { S._p4ChartGroupIdx = gi; renderResults(); }
            },
              h('span', { class: 'row', style: 'gap:6px;font-weight:600' },
                h('span', { class: 'badge small ' + (gIsBu ? 'test' : 'ref') }, gIsBu ? 'BU' : 'CU'),
                gr.group.name
              ),
              h('span', { style: 'font-weight:700' }, gIsBu ? `Avg ${fmt(gr.buRes?.avg, 1)}% · SD ${fmt(gr.buRes?.sd, 2)}%` : `Avg ${fmt(gr.avRes?.mean, 1)}% · AV ${fmt(gr.avRes?.avRounded, 1)}`)
            );
          })
        ) : null
      ),
      h('div', { class: 'p4-hero-meta' }, h('span', null, `Tanggal: ${p.analysisDate || '–'}`), h('span', null, `Scientist AD: ${p.scientist || '–'}`))
    ),
    h('div', { class: 'p4-chart-panel' },
      h('div', { class: 'mhead', style: 'margin-bottom:6px;gap:6px;flex-wrap:wrap' },
        h('b', { style: 'font-size:12.5px' }, chartIsBu ? `Heatmap Posisi Mixer (${chartGr?.group?.name || 'BU'})` : `Distribusi Unit % Kadar (${chartGr?.group?.name || 'CU'})`),
        (ar.groupResults || []).length > 1 ? h('div', { class: 'sst-tabs' },
          ar.groupResults.map((gr, gi) => h('button', { type: 'button', class: 'sst-tab' + (chartGroupIdx === gi ? ' on' : ''), onclick: () => { S._p4ChartGroupIdx = gi; renderResults(); } }, gr.group.name))
        ) : h('span', { class: 'small muted' }, chartIsBu ? 'Hijau = Dalam Batas · Merah = Di Luar Batas' : '— X̄ Biru · Zona Hijau = Batas L2')
      ),
      h('div', { html: buildAssaySvgChart(ar, chartGroupIdx) })
    )
  ));

  // 5. Kartu Vierordt 2λ (bila aktif)
  if (res.isVierordt && res.vierordtMatrix) {
    const vm = res.vierordtMatrix;
    box.append(h('div', { class: 'card review-card is-uks' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px' },
        h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip uks' }, '2λ'), h('h2', { style: 'margin:0' }, vm.subMode === 'q_abs' ? 'Parameter Matriks Q-Absorbance UV-Vis' : 'Matriks Absorptivitas 2×2 (Vierordt)')),
        h('span', { class: 'badge ' + (vm.matrixValid ? 'ok' : 'err') }, vm.matrixValid ? 'Matriks Valid' : 'Matriks Singular / Tidak Valid')
      ),
      h('div', { class: 'std-stat-strip', style: 'margin:0' },
        [
          ['Panjang Gelombang', `λ1 = ${vm.lambda1} nm · λ2 = ${vm.lambda2} nm`],
          ['Cuvet / Blank', `b = ${fmtSmartNum(vm.bLen)} cm · Blank (${fmtSmartNum(vm.bl1)}, ${fmtSmartNum(vm.bl2)})`],
          ['aX (λ1 / λ2)', `${isFinite(vm.aX1) ? fmt(vm.aX1, 3) : '–'} / ${isFinite(vm.aX2) ? fmt(vm.aX2, 3) : '–'}`],
          ['aY (λ1 / λ2)', `${isFinite(vm.aY1) ? fmt(vm.aY1, 3) : '–'} / ${isFinite(vm.aY2) ? fmt(vm.aY2, 3) : '–'}`],
          vm.subMode === 'q_abs' ? ['qX / qY', `${isFinite(vm.qX) ? fmt(vm.qX, 3) : '–'} / ${isFinite(vm.qY) ? fmt(vm.qY, 3) : '–'}`] : ['Determinan', isFinite(vm.det) ? fmt(vm.det, 2) : '–']
        ].map(([lbl, val]) => h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, lbl), h('span', { class: 'val' }, val)))
      )
    ));
  }

  // 6. Kartu Kurva Kalibrasi Linear + Chart (bila calib_linear)
  if (!isWv && ar.quantMode === 'calib_linear' && ar.calibResult) {
    const cr = ar.calibResult;
    const sign = cr.b >= 0 ? '+' : '−';
    box.append(h('div', { class: 'card review-card is-uks' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
        h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip uks' }, 'KURVA'), h('h2', { style: 'margin:0' }, `Kurva Kalibrasi Linear — ${ar.analyteName}`)),
        cr.valid ? h('span', { class: 'badge info' }, `y = ${fmtSmartNum(cr.a, 4)}x ${sign} ${fmtSmartNum(Math.abs(cr.b), 4)}`) : null
      ),
      h('div', { class: 'calib-grid' },
        h('div', null,
          cr.valid ? h('div', { class: 'tblwrap', style: 'margin:0' },
            h('table', { class: 'tbl tbl-compact' },
              h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Level'), h('th', { class: 'ctr' }, 'n'), h('th', null, `Conc (${cr.unit})`), h('th', null, ar.useIs ? 'Mean Rasio' : 'Mean Area'), h('th', null, 'Back-Calc'), h('th', null, '%Recovery'))),
              h('tbody', null, cr.points.map(pt => h('tr', null,
                h('td', { class: 'lft', style: 'font-weight:600' }, pt.label || pt.level?.key || ''),
                h('td', { class: 'ctr' }, String(pt.level?.nInj || 1)),
                h('td', null, fmtSmartNum(pt.x, 3)),
                h('td', null, fmt(pt.y, 4)),
                h('td', null, isFinite(pt.calcConc) ? fmtSmartNum(pt.calcConc, 3) : '–'),
                h('td', null, isFinite(pt.backCalcPct) ? fmt(pt.backCalcPct, 1) + '%' : '–')
              )))
            )
          ) : h('div', { class: 'banner warn' }, cr.error || 'Data kalibrasi belum lengkap.')
        ),
        h('div', { class: 'p4-chart-panel', style: 'padding:10px' }, buildCalibSvgChart(ar, cr))
      )
    ));
  }

  // 7. Kartu Terpadu Uji Kesesuaian Sistem (SST: *UKS + *STANDAR — Identik Assay!)
  const activePart = (S.model?.isFdc && Array.isArray(S.model.analyteModels) && S.model.analyteModels[activeIdx]) ? S.model.analyteModels[activeIdx] : S.model;
  const uksSets = S.model?.uksSets || [];
  const stdSets = (!isWv && activePart?.stdSets) ? activePart.stdSets : [];
  if (!isWv && (uksSets.length || stdSets.length)) {
    if (!S.p4SstTab || (S.p4SstTab === 'uks' && !uksSets.length)) S.p4SstTab = uksSets.length ? 'uks' : 'std';
    const curSstTab = S.p4SstTab;
    const sstTabBar = uksSets.length ? h('div', { class: 'sst-tabs' },
      h('button', { type: 'button', class: 'sst-tab' + (curSstTab === 'uks' ? ' on' : ''), onclick: () => { S.p4SstTab = 'uks'; renderResults(); } }, `UKS (${uksSets.length})`),
      stdSets.length ? h('button', { type: 'button', class: 'sst-tab' + (curSstTab === 'std' ? ' on' : ''), onclick: () => { S.p4SstTab = 'std'; renderResults(); } }, `Standar (${stdSets.reduce((a, x) => a + x.stdRows.length, 0)} inj)`) : null,
      stdSets.length ? h('button', { type: 'button', class: 'sst-tab' + (curSstTab === 'all' ? ' on' : ''), onclick: () => { S.p4SstTab = 'all'; renderResults(); } }, 'Semua') : null
    ) : null;

    const isCalibMode = ar.quantMode === 'calib_linear';
    const rsdLim = toNum(p.critRsdMax) || 2.0;
    const buildStdTbl = s => {
      const st = ar.stdStatsMap[s.id];
      if (!st) return null;
      const isIs = Boolean(ar.useIs), nR = Math.max(1, s.stdRows.length);
      if (isCalibMode) {
        return h('div', { style: 'min-width:0' },
          h('div', { class: 'sst-subhead' }, h('span', null, `*STANDAR — ${s.name}`), h('span', { class: 'submeta' }, `${s.stdRows.length} injeksi · Kurva Kalibrasi`)),
          h('div', { class: 'tblwrap', style: 'margin:0' },
            h('table', { class: 'tbl tbl-compact' },
              h('thead', null, h('tr', null,
                h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'lft' }, 'Nama Injeksi'), h('th', { class: 'ctr' }, 'Level'),
                isIs ? h('th', null, 'Area Analit') : null, isIs ? h('th', null, 'Area IS') : null,
                h('th', null, isIs ? 'Rasio (A/IS)' : 'Area Standar'), h('th', null, 'TF'), h('th', null, 'Plates')
              )),
              h('tbody', null,
                s.stdRows.map((r, i) => h('tr', null,
                  h('td', { class: 'ctr' }, String(i + 1)),
                  h('td', { class: 'lft' }, r.name || '–'),
                  h('td', { class: 'ctr' }, extractCalibLevelKey(r.name).label),
                  isIs ? h('td', null, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–') : null,
                  isIs ? h('td', null, isFinite(toNum(r.isArea)) ? fmt(toNum(r.isArea), 4) : '–') : null,
                  h('td', null, isFinite(isIs ? toNum(r.respVal) : toNum(r.area)) ? fmt(isIs ? toNum(r.respVal) : toNum(r.area), 4) : '–'),
                  h('td', null, isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 1) : '–'),
                  h('td', null, isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '–')
                )),
                h('tr', { class: 'stat-avg' },
                  h('td', { colSpan: isIs ? 6 : 4, class: 'ctr' }, 'Rata-rata'),
                  h('td', null, isFinite(st.meanTail) ? fmt(st.meanTail, 1) : '–'),
                  h('td', null, isFinite(st.meanPlates) ? fmt(st.meanPlates, 1) : '–')
                )
              )
            )
          )
        );
      }
      return h('div', { style: 'min-width:0' },
        h('div', { class: 'sst-subhead' }, h('span', null, `*STANDAR — ${s.name}`), h('span', { class: 'submeta' }, ar.pot?.displayStr ? `Potensi: ${ar.pot.displayStr}` : `${s.stdRows.length} injeksi`)),
        h('div', { class: 'tblwrap', style: 'margin:0' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null,
              h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'ctr' }, 'Ws (mg)'), h('th', { class: 'ctr' }, 'Ds'),
              isIs ? h('th', null, 'Area Analit') : null, isIs ? h('th', null, 'Area IS') : null,
              h('th', null, isIs ? 'Rasio (A/IS)' : 'Area Standar'), h('th', null, 'Rata-rata'), h('th', null, 'SD'), h('th', null, '%RSD'), h('th', null, 'TF'), h('th', null, 'Plates')
            )),
            h('tbody', null,
              s.stdRows.map((r, i) => h('tr', null,
                h('td', { class: 'ctr' }, String(i + 1)),
                i === 0 ? h('td', { rowSpan: nR, class: 'merged-cell ctr param-muted' }, isFinite(st.ws) ? fmt(st.ws, 2) : '–') : null,
                i === 0 ? h('td', { rowSpan: nR, class: 'merged-cell ctr param-muted' }, isFinite(st.ds) ? fmtSmartNum(st.ds, 2) : '–') : null,
                isIs ? h('td', null, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–') : null,
                isIs ? h('td', null, isFinite(toNum(r.isArea)) ? fmt(toNum(r.isArea), 4) : '–') : null,
                h('td', null, isFinite(isIs ? toNum(r.respVal) : toNum(r.area)) ? fmt(isIs ? toNum(r.respVal) : toNum(r.area), 4) : '–'),
                i === 0 ? h('td', { rowSpan: nR, class: 'merged-cell' }, isFinite(st.meanArea) ? fmt(st.meanArea, 4) : '–') : null,
                i === 0 ? h('td', { rowSpan: nR, class: 'merged-cell param-muted' }, isFinite(st.sdArea) ? fmt(st.sdArea, 4) : '–') : null,
                i === 0 ? h('td', { rowSpan: nR, class: 'merged-cell ' + (st.rsdArea > rsdLim ? 'bad' : 'ok-cell') }, isFinite(st.rsdArea) ? fmt(st.rsdArea, 2) + '%' : '–') : null,
                h('td', null, isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 1) : '–'),
                h('td', null, isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '–')
              )),
              h('tr', { class: 'stat-avg' },
                h('td', { colSpan: isIs ? 9 : 7, class: 'ctr' }, 'Rata-rata'),
                h('td', null, isFinite(st.meanTail) ? fmt(st.meanTail, 1) : '–'),
                h('td', null, isFinite(st.meanPlates) ? fmt(st.meanPlates, 1) : '–')
              )
            )
          )
        )
      );
    };

    const sstCard = h('div', { class: 'card review-card is-uks' },
      h('div', { class: 'mhead' },
        h('div', { class: 'mhead-title' }, h('span', { class: 'sec-chip uks' }, 'SST'), h('h2', { style: 'margin:0' }, uksSets.length ? 'Uji Kesesuaian Sistem (*UKS & *STANDAR)' : 'Uji Kesesuaian Sistem (*STANDAR)')),
        h('div', { class: 'mhead-meta' }, sstTabBar, makeSummaryPill('SST', sstAllRows))
      )
    );
    if (uksSets.length && (curSstTab === 'uks' || curSstTab === 'all' || !stdSets.length)) {
      sstCard.append(h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, uksSets.map(u => {
        const ust = res.uksStatsMap?.[u.id];
        if (!ust) return null;
        return h('div', null,
          h('div', { class: 'sst-subhead' }, h('span', null, `*${u.name.toUpperCase()}`), h('span', { class: 'submeta' }, `${u.rows.length} injeksi`)),
          h('div', { class: 'tblwrap', style: 'margin:0' }, h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'lft' }, 'Injeksi'), h('th', null, 'RT'), h('th', null, 'Area'), h('th', null, 'Tailing'), h('th', null, 'Plates'))),
            h('tbody', null, u.rows.map((r, i) => h('tr', null,
              h('td', { class: 'ctr' }, String(i + 1)), h('td', { class: 'lft' }, r.name),
              h('td', null, isFinite(toNum(r.rt)) ? fmt(toNum(r.rt), 3) : '–'), h('td', null, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–'),
              h('td', null, isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 2) : '–'), h('td', null, isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '–')
            )))
          ))
        );
      })));
    }
    if (stdSets.length && (curSstTab === 'std' || curSstTab === 'all' || !uksSets.length)) {
      sstCard.append(h('div', { style: (uksSets.length && curSstTab === 'all') ? 'margin-top:12px;display:flex;flex-direction:column;gap:10px' : 'display:flex;flex-direction:column;gap:10px' }, stdSets.map(buildStdTbl)));
    }
    if (sstAllRows.length) {
      sstCard.append(h('div', { class: 'sst-crit-divider' },
        h('div', { class: 'sst-crit-divider-head' }, h('b', null, 'Evaluasi Kriteria SST'), makeSummaryPill('Total SST', sstAllRows)),
        buildCriteriaTable(sstAllRows, false)
      ));
    }
    box.append(sstCard);
  }

  // 8. Tabel Detail Per Kelompok (*MIXING AWAL, *MIXING AKHIR, *SAMPEL CORE, *SAMPEL COAT, *WEIGHT VARIATION)
  const isV = Boolean(res.isVierordt || ar.quantMode === 'vierordt');
  const isC = ar.quantMode === 'calib_linear';
  const showWsDsP = !isC && !isV && !isWv;
  const potEffVal = isFinite(ar.pot?.pEff) ? ar.pot.pEff * (ar.pot?.mrFactor || 1) : NaN;

  (ar.groupResults || []).forEach(gr => {
    const gType = gr.groupType || ar.cubuMode || cubu.mode || 'BU';
    const gIsBu = gType === 'BU';
    const isAwalOrCore = /awal|core|inti/i.test(gr.group.name);
    const stdSt = gr.stdSt;
    const nRows = Math.max(1, gr.unitCells.length);
    const buShowVial = gIsBu && cubu.buWeighMode === 'vial_tare';
    const wvShowTare = isWv && cubu.wvUseTare;
    const stats = gIsBu ? gr.buRes : gr.avRes;
    const loB = gIsBu ? (cubu.buCrit.useIndiv ? (toNum(cubu.buCrit.indivMin) || 85) : (toNum(cubu.buCrit.meanMin) || 90)) : (gr.avRes?.minAllowed || 75);
    const hiB = gIsBu ? (cubu.buCrit.useIndiv ? (toNum(cubu.buCrit.indivMax) || 115) : (toNum(cubu.buCrit.meanMax) || 110)) : (gr.avRes?.maxAllowed || 125);

    const headCols = [
      h('th', { class: gIsBu ? 'lft' : 'ctr' }, gIsBu ? 'Posisi Mixer' : 'Unit'),
      isV ? [h('th', null, 'Abs λ1'), h('th', null, 'Abs λ2'), h('th', null, 'C (mg/mL)')]
        : (ar.useIs ? [h('th', null, 'Area Analit'), h('th', null, 'Area IS'), h('th', null, 'Rasio')]
          : h('th', null, isWv ? 'Bobot Netto w_i (mg)' : 'Area Sampel')),
      isC ? h('th', null, `C (${ar.calibResult?.unit || 'ug/mL'})`) : null,
      wvShowTare ? [h('th', null, 'Gross (mg)'), h('th', null, 'Tare (mg)')] : null,
      showWsDsP ? h('th', { class: 'ctr' }, 'Ws (mg)') : null,
      buShowVial ? [h('th', null, 'Vial+Isi'), h('th', null, 'Vial Kosong')] : null,
      gIsBu ? h('th', null, 'Wu (mg)') : null,
      gIsBu ? h('th', { class: 'ctr' }, 'Avg.Wt') : null,
      showWsDsP ? h('th', { class: 'ctr' }, 'Ds') : null,
      !isWv ? h('th', { class: 'ctr' }, 'Du') : null,
      !isWv ? h('th', { class: 'ctr' }, 'L (mg)') : null,
      showWsDsP ? h('th', { class: 'ctr' }, 'P_eff') : null,
      h('th', null, '% Kadar (x_i)'),
      (!gIsBu && gr.avRes?.n >= 30) ? h('th', { class: 'ctr' }, 'Batas L2') : null
    ];

    const colSpanPreKadar = (isV ? 4 : (ar.useIs ? 4 : 2)) + (isC ? 1 : 0) + (wvShowTare ? 2 : 0) + (showWsDsP ? 3 : 0) + (buShowVial ? 2 : 0) + (gIsBu ? 2 : 0) + (!isWv ? 2 : 0);

    box.append(h('div', { class: 'card review-card ' + (gIsBu ? 'is-sample' : 'is-std') },
      h('div', { class: 'mhead' },
        h('div', { class: 'mhead-title', style: 'flex-wrap:wrap;gap:6px' },
          h('span', { class: 'sec-chip ' + (gIsBu ? 'smp' : 'std') }, gIsBu ? 'BU' : (isWv ? 'WV' : 'CU')),
          h('h2', { style: 'margin:0' }, `*${gr.group.name.toUpperCase()}`),
          h('span', { class: 'small muted' }, `${gr.unitCells.length} data`)
        ),
        h('div', { class: 'mhead-meta' },
          stdSt && !isC && !isV ? h('span', null, `Acuan: ${stdSt.stdSet?.name || 'Standar'} (Mean ${fmt(stdSt.meanArea, 4)})`) : null,
          gIsBu
            ? h('span', { class: 'badge small ' + (gr.buRes?.pass === true ? 'ok' : (gr.buRes?.pass === false ? 'err' : 'warn')) }, `SD ${fmt(gr.buRes?.sd, 2)}% · RSD ${fmt(gr.buRes?.rsd, 2)}%`)
            : h('span', { class: 'badge small ' + (gr.avRes?.pass === true ? 'ok' : (gr.avRes?.pass === false ? 'err' : 'warn')) }, `AV = ${isFinite(gr.avRes?.avRounded) ? fmt(gr.avRes.avRounded, 1) : '–'}`)
        )
      ),
      h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact' },
          h('thead', null, h('tr', null, headCols)),
          h('tbody', null,
            gr.unitCells.map((c, ci) => {
              const isOut = !gIsBu ? Boolean(gr.avRes?.outlierIndices?.includes(ci)) : (isFinite(c.pctKadar) && (c.pctKadar < loB || c.pctKadar > hiB));
              return h('tr', null,
                gIsBu ? h('td', { class: 'lft', style: 'font-weight:700' }, c.posKey) : h('td', { class: 'ctr', style: 'font-weight:700' }, `Unit ${c.unitNo}`),
                isV ? [h('td', null, isFinite(c.area) ? fmt(c.area, 4) : '–'), h('td', null, isFinite(c.area2) ? fmt(c.area2, 4) : '–'), h('td', null, isFinite(c.calcConc) ? fmtSmartNum(c.calcConc, 4) : '–')]
                  : (ar.useIs ? [h('td', null, isFinite(c.area) ? fmt(c.area, 4) : '–'), h('td', null, isFinite(c.isArea) ? fmt(c.isArea, 4) : '–'), h('td', null, isFinite(c.respVal) ? fmt(c.respVal, 4) : '–')]
                    : h('td', null, isFinite(c.area) ? fmt(c.area, isWv ? 2 : 4) : '–')),
                isC ? h('td', null, isFinite(c.calcConc) ? fmtSmartNum(c.calcConc, 4) : '–') : null,
                wvShowTare ? [h('td', { class: 'param-muted' }, isFinite(c.gross) ? fmt(c.gross, 2) : '–'), h('td', { class: 'param-muted' }, isFinite(c.tare) ? fmt(c.tare, 2) : '–')] : null,
                (showWsDsP && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(stdSt?.ws) ? fmt(stdSt.ws, 2) : '–') : null,
                buShowVial ? [h('td', { class: 'param-muted' }, isFinite(c.gross) ? fmt(c.gross, 2) : '–'), h('td', { class: 'param-muted' }, isFinite(c.tare) ? fmt(c.tare, 2) : '–')] : null,
                gIsBu ? h('td', null, isFinite(c.wu) ? fmt(c.wu, 2) : '–') : null,
                (gIsBu && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(gr.avgWt) ? fmt(gr.avgWt, 2) : '–') : null,
                (showWsDsP && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(stdSt?.ds) ? fmtSmartNum(stdSt.ds, 2) : '–') : null,
                (!isWv && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(gr.du) ? fmtSmartNum(gr.du, 2) : '–') : null,
                (!isWv && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(gr.L) ? fmtSmartNum(gr.L, 2) : '–') : null,
                (showWsDsP && ci === 0) ? h('td', { rowSpan: nRows, class: 'merged-cell ctr param-muted' }, isFinite(potEffVal) ? fmt(potEffVal, 2) : '–') : null,
                h('td', { class: 'kadar-emph ' + (isOut ? 'bad' : (isFinite(c.pctKadar) ? 'ok-cell' : '')) }, isFinite(c.pctKadar) ? `${fmt(c.pctKadar, 1)}%` : '–'),
                (!gIsBu && gr.avRes?.n >= 30) ? h('td', { class: 'ctr' }, isOut ? h('span', { class: 'badge err small' }, 'Outlier L2') : h('span', { class: 'badge ok small' }, 'OK')) : null
              );
            }),
            h('tr', { class: 'stat-avg' },
              h('td', { colSpan: colSpanPreKadar, class: 'lft' }, `Rata-rata · SD · %RSD · Min–Max`),
              h('td', { class: 'kadar-emph' }, isFinite(gIsBu ? stats?.avg : stats?.mean)
                ? `${fmt(gIsBu ? stats.avg : stats.mean, 2)}% (SD ${fmt(stats.sd, 2)}% · RSD ${fmt(stats.rsd, 2)}% · ${fmt(stats.min, 1)}–${fmt(stats.max, 1)}%)`
                : '–'),
              (!gIsBu && gr.avRes?.n >= 30) ? h('td', { class: 'ctr' }, `AV = ${isFinite(gr.avRes?.avRounded) ? fmt(gr.avRes.avRounded, 1) : '–'}`) : null
            )
          )
        )
      )
    ));
  });

  // 9. Ringkasan Akhir Kriteria Penerimaan (buildCriteriaTable persis Assay!)
  const critRows = res.criteriaRows || [];
  const passCount = critRows.filter(c => c.pass === true).length;
  box.append(h('div', { class: 'card review-card is-crit' },
    h('div', { class: 'mhead', style: 'margin-bottom:8px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'sec-chip crt' }, 'RINGKASAN'),
        h('h2', { style: 'margin:0' }, 'Kriteria Penerimaan & Kesimpulan Evaluasi' + (isMultiAnalyte ? ' (Seluruh Analit)' : ''))
      ),
      critRows.length ? makeSummaryPill('Kriteria', critRows) : h('span', { class: 'badge info small' }, `${passCount}/${critRows.length}`)
    ),
    buildCriteriaTable(critRows, true)
  ));
}

// ==================== STEP 4 EXPORTS (CSV / TSV / PRINT / PDF — KUALITAS ASSAY) ====================
function buildDelimitedExport(sep) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const isMixed = Boolean(res.isMixedBuCu);
  const hasAnyBu = res.hasBu !== undefined ? Boolean(res.hasBu) : (cubu.mode === 'BU');
  const isOnlyWv = !hasAnyBu && cubu.cuMethod === 'wv';
  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  const lines = [];
  const row = arr => lines.push(arr.map(v => { const s = String(v ?? ''); return (sep === ',' && (s.includes(',') || s.includes('"'))) ? `"${s.replace(/"/g, '""')}"` : s; }).join(sep));

  const titleMode = isMixed ? 'BLEND & CONTENT UNIFORMITY (BU & CU)' : (hasAnyBu ? 'BLEND UNIFORMITY (BU)' : (isOnlyWv ? 'WEIGHT VARIATION (WV)' : 'CONTENT UNIFORMITY (CU)'));
  row([`LAPORAN ${titleMode} — ${(p.sampleName || 'PRODUK').toUpperCase()}`]);
  row(['Produk', p.sampleName || '-', 'Batch No.', p.sampleBatch || '-', 'Tanggal Analisa', p.analysisDate || '-', 'Scientist AD', p.scientist || '-']);
  if (!isOnlyWv) row(['Nama Standar', p.stdName || '-', 'No. LSA', p.stdLsa || '-', 'Potensi', res.pot?.displayStr || '-']);
  row([]);

  analyteList.forEach((ar, ai) => {
    if (analyteList.length > 1) row([`=== ANALIT ${ai + 1}: ${ar.analyteName} ===`]);
    (ar.groupResults || []).forEach(gr => {
      const gIsBu = (gr.groupType || ar.cubuMode || cubu.mode) === 'BU';
      const gIsWv = !gIsBu && cubu.cuMethod === 'wv';
      row([`*${gr.group.name.toUpperCase()} [${gIsBu ? 'BU' : 'CU'}]`]);
      row([gIsBu ? 'Posisi' : 'Unit', gIsWv ? 'Bobot (mg)' : 'Area/Respons', gIsBu ? 'Wu (mg)' : 'Unit Parameter', '% Kadar']);
      gr.unitCells.forEach(c => row([
        gIsBu ? c.posKey : `Unit ${c.unitNo}`,
        isFinite(c.area) ? fmtDot(c.area, gIsWv ? 2 : 4) : '',
        gIsBu ? (isFinite(c.wu) ? fmtDot(c.wu, 2) : '') : (gIsWv ? `Wbar=${fmtDot(ar.Wbar, 2)}` : `Du=${fmtSmartNum(gr.du)}`),
        isFinite(c.pctKadar) ? fmtDot(c.pctKadar, 1) : ''
      ]));
      const st = gIsBu ? gr.buRes : gr.avRes;
      row(['Rata-rata', isFinite(gIsBu ? st?.avg : st?.mean) ? fmtDot(gIsBu ? st.avg : st.mean, 2) : '', 'SD', isFinite(st?.sd) ? fmtDot(st.sd, 2) : '', '%RSD', isFinite(st?.rsd) ? fmtDot(st.rsd, 2) : '', gIsBu ? 'Min-Max' : 'AV USP', !gIsBu && isFinite(st?.avRounded) ? fmtDot(st.avRounded, 1) : '']);
      row([]);
    });
  });

  row(['KRITERIA PENERIMAAN']);
  row(['Komponen', 'Parameter', 'Hasil', 'Syarat', 'Kesimpulan']);
  (res.criteriaRows || []).forEach(cr => row([cr.component || cr.componentGroup || '', cr.parameter, cr.resultText, cr.criteriaText, cr.pass === true ? 'Memenuhi Syarat' : (cr.pass === false ? 'Tidak Memenuhi Syarat' : 'Belum Lengkap')]));
  return lines.join('\n');
}

function printReportWindow() {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const isMixed = Boolean(res.isMixedBuCu);
  const hasAnyBu = res.hasBu !== undefined ? Boolean(res.hasBu) : (cubu.mode === 'BU');
  const isOnlyWv = !hasAnyBu && cubu.cuMethod === 'wv';
  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  const w = window.open('', '_blank', 'width=980,height=760');
  if (!w) return;
  const printDate = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  const a0 = analyteList[0];
  const firstBuGi = (a0?.groupResults || []).findIndex(gr => (gr.groupType || a0.cubuMode || cubu.mode) === 'BU');
  const firstCuGi = (a0?.groupResults || []).findIndex(gr => (gr.groupType || a0.cubuMode || cubu.mode) !== 'BU');
  const chartUrls = [];
  if (isMixed) {
    if (firstBuGi >= 0) { const u = drawAssayCanvasChart(a0, 620, 250, firstBuGi); if (u) chartUrls.push({ label: 'Heatmap BU', url: u }); }
    if (firstCuGi >= 0) { const u = drawAssayCanvasChart(a0, 620, 190, firstCuGi); if (u) chartUrls.push({ label: 'Distribusi CU', url: u }); }
  } else {
    const u = drawAssayCanvasChart(a0, 620, hasAnyBu ? 250 : 190);
    if (u) chartUrls.push({ label: '', url: u });
  }
  const secHtml = analyteList.map((ar, ai) => {
    const titlePrefix = analyteList.length > 1 ? `<div class="sec-title">ANALIT ${ai + 1}: ${escHtml(ar.analyteName)}</div>` : '';
    const grpHtml = (ar.groupResults || []).map(gr => {
      const gIsBu = (gr.groupType || ar.cubuMode || cubu.mode) === 'BU';
      const gIsWv = !gIsBu && cubu.cuMethod === 'wv';
      const st = gIsBu ? gr.buRes : gr.avRes;
      return `<div class="sec-title">*${escHtml(gr.group.name.toUpperCase())} [${gIsBu ? 'BU' : 'CU'}]</div>
      <table class="sheet-table">
        <thead><tr><th>${gIsBu ? 'Posisi' : 'Unit'}</th><th>${gIsWv ? 'Bobot (mg)' : 'Area'}</th>${gIsBu ? '<th>Wu (mg)</th>' : ''}<th>% Kadar</th></tr></thead>
        <tbody>${gr.unitCells.map(c => `<tr><td class="ctr"><b>${escHtml(gIsBu ? c.posKey : `Unit ${c.unitNo}`)}</b></td><td class="num">${isFinite(c.area) ? fmt(c.area, gIsWv ? 2 : 4) : '-'}</td>${gIsBu ? `<td class="ctr">${isFinite(c.wu) ? fmt(c.wu, 2) : '-'}</td>` : ''}<td class="ctr"><b>${isFinite(c.pctKadar) ? fmt(c.pctKadar, 1) + '%' : '-'}</b></td></tr>`).join('')}
        <tr class="highlight"><td colspan="${gIsBu ? 3 : 2}">Rata-rata: ${fmt(gIsBu ? st?.avg : st?.mean, 2)}% · SD: ${fmt(st?.sd, 2)}% · %RSD: ${fmt(st?.rsd, 2)}%</td><td class="ctr">${!gIsBu && isFinite(st?.avRounded) ? `AV = ${fmt(st.avRounded, 1)}` : (st?.pass === true ? 'MS' : (st?.pass === false ? 'TMS' : '-'))}</td></tr>
        </tbody>
      </table>`;
    }).join('');
    return titlePrefix + grpHtml;
  }).join('');

  const critHtml = `<div class="sec-title">KRITERIA PENERIMAAN</div>
  <table class="sheet-table"><thead><tr><th style="text-align:left">Komponen</th><th style="text-align:left">Parameter</th><th>Hasil</th><th>Kriteria</th><th>Status</th></tr></thead>
  <tbody>${(res.criteriaRows || []).map(cr => `<tr><td><b>${escHtml(cr.component || cr.componentGroup || '')}</b></td><td>${escHtml(cr.parameter)}</td><td class="ctr">${escHtml(cr.resultText)}</td><td class="ctr">${escHtml(cr.criteriaText)}</td><td class="ctr" style="font-weight:700;color:${cr.pass === true ? '#15803d' : (cr.pass === false ? '#b91c1c' : '#b45309')}">${cr.pass === true ? 'Memenuhi Syarat' : (cr.pass === false ? 'Tidak Memenuhi Syarat' : 'Belum Lengkap')}</td></tr>`).join('')}</tbody></table>`;

  const modeShort = isMixed ? 'BU & CU' : (hasAnyBu ? 'BU' : 'CU');
  const modeLong = isMixed ? 'BLEND & CONTENT UNIFORMITY (BU & CU)' : (hasAnyBu ? 'BLEND UNIFORMITY (BU)' : (isOnlyWv ? 'WEIGHT VARIATION (WV)' : 'CONTENT UNIFORMITY (CU)'));
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Laporan ${modeShort} — ${escHtml(p.sampleName || 'Produk')}</title>
  <style>@page{size:A4 portrait;margin:12mm}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#0f172a;margin:0;padding:14px;font-size:9.5px}
  .rep-header{border:1px solid #cbd5e1;border-top:3.5px solid #1d4ed8;background:#f8fafc;padding:9px 14px;text-align:center;border-radius:6px;margin-bottom:10px}
  .rep-header h1{margin:0 0 2px;font-size:13px;font-weight:800}.rep-header .sub{font-size:10px;font-weight:700;color:#1d4ed8}.rep-header p{margin:2px 0 0;font-size:8.5px;color:#64748b}
  .sec-title{font-size:10px;font-weight:700;color:#1d4ed8;margin:10px 0 4px;border-bottom:1.5px solid #1d4ed8;padding-bottom:2px}
  table.sheet-table{width:100%;border-collapse:collapse;margin-bottom:8px;font-size:8.8px}
  table.sheet-table th,table.sheet-table td{border:1px solid #cbd5e1;padding:4px 5px;vertical-align:middle}
  table.sheet-table th{background:#f1f5f9;font-weight:700;text-align:center}table.sheet-table td.num{text-align:right}table.sheet-table td.ctr{text-align:center}
  table.sheet-table td.lbl{background:#f8fafc;font-weight:600;width:18%}table.sheet-table tr.highlight{background:#eff6ff;font-weight:700}
  .sign-table{width:100%;border-collapse:collapse;margin-top:14px;font-size:9.5px}.sign-table th,.sign-table td{border:1px solid #cbd5e1;text-align:center;padding:6px;width:50%}</style></head>
  <body><div class="rep-header"><h1>LAPORAN ANALISA — ${modeLong}</h1><div class="sub">Analytical Development · Pharos Indonesia</div>
  <p>Produk: ${escHtml(p.sampleName || '-')} · Batch: ${escHtml(p.sampleBatch || '-')} · Tanggal: ${escHtml(p.analysisDate || '-')} · Scientist: ${escHtml(p.scientist || '-')} · Dicetak: ${escHtml(printDate)}</p></div>
  <table class="sheet-table"><tr><th colspan="2" style="text-align:left">Informasi Standar</th><th colspan="2" style="text-align:left">Informasi Sampel</th></tr>
  <tr><td class="lbl">Standar</td><td><b>${escHtml(isOnlyWv ? 'Weight Variation' : (p.stdName || '-'))}</b></td><td class="lbl">Produk</td><td><b>${escHtml(p.sampleName || '-')}</b></td></tr>
  <tr><td class="lbl">No. LSA</td><td>${escHtml(p.stdLsa || '-')}</td><td class="lbl">Batch No.</td><td><b>${escHtml(p.sampleBatch || '-')}</b></td></tr>
  <tr><td class="lbl">Potensi</td><td>${escHtml(res.pot?.displayStr || '-')}</td><td class="lbl">Referensi</td><td>${escHtml(p.methodRef || '-')}</td></tr></table>
  ${chartUrls.map(ch => `<div style="text-align:center;margin:6px 0">${ch.label ? `<div style="font-size:8.5px;font-weight:700;color:#475569;margin-bottom:2px">${escHtml(ch.label)}</div>` : ''}<img src="${ch.url}" style="max-width:100%;border:1px solid #e2e8f0;border-radius:4px"></div>`).join('')}
  ${secHtml}${critHtml}
  <table class="sign-table"><tr><th>Dilakukan oleh :</th><th>Diperiksa oleh :</th></tr><tr><td style="height:52px;vertical-align:bottom;font-weight:700">${escHtml(p.scientist || '')}</td><td></td></tr></table>
  <script>window.onload=()=>window.print();<\/script></body></html>`);
  w.document.close();
}

function exportPDF() {
  const res = computeAssayResults();
  const jsPDFClass = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDFClass) { printReportWindow(); return; }
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const c = PDF_REPORT_SPEC.colors;
  const isMixed = Boolean(res.isMixedBuCu);
  const hasAnyBu = res.hasBu !== undefined ? Boolean(res.hasBu) : (cubu.mode === 'BU');
  const isOnlyWv = !hasAnyBu && cubu.cuMethod === 'wv';
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const printDate = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  const modeLong = isMixed ? 'BLEND & CONTENT UNIFORMITY (BU & CU)' : (hasAnyBu ? 'BLEND UNIFORMITY (BU)' : (isOnlyWv ? 'WEIGHT VARIATION (WV)' : 'CONTENT UNIFORMITY (CU)'));
  let curY = renderPdfDocHeader(doc, {
    title: `LAPORAN ANALISA — ${modeLong} ${(p.sampleName || 'PRODUK').toUpperCase()}`,
    subtitle: 'Analytical Development - Pharos Indonesia',
    metaLine: `Tanggal Analisa: ${p.analysisDate || '-'}  |  Scientist AD: ${p.scientist || '-'}  |  Dicetak: ${printDate}  |  ${APP_VERSION}`
  });

  curY = renderPdfInfoTable(doc, curY,
    [
      ['Nama Standar', isOnlyWv ? 'Weight Variation' : (p.stdName || '-')],
      ['No. LSA', p.stdLsa || '-'],
      ['Potensi', res.pot?.displayStr || '-'],
      ['Expired Date', p.stdEd || '-'],
      ['Manufacturer', p.stdManufacturer || '-']
    ],
    [
      ['Nama Sampel', p.sampleName || '-'],
      ['Batch No.', p.sampleBatch || '-'],
      ['Manufacturing Date', p.sampleMfgDate || '-'],
      ['Expired Date', p.sampleEd || '-'],
      ['Referensi', p.methodRef || '-']
    ]
  );

  // *STANDAR / SST Table (when not pure WV)
  if (!isOnlyWv) {
    (S.model?.stdSets || []).forEach(ss => {
      const st = res.stdStatsMap && res.stdStatsMap[ss.id];
      const rows = ss.stdRows || [];
      if (!rows.length) return;
      const sStart = renderPdfSectionTitle(doc, curY, `*STANDAR — ${ss.name.toUpperCase()}`, 24);
      const sBody = rows.map((r, i) => [
        i + 1,
        i === 0 ? { content: isFinite(st?.ws) ? fmtSmartNum(st.ws) : '-', rowSpan: rows.length, styles: { halign: 'center', valign: 'middle' } } : null,
        i === 0 ? { content: isFinite(st?.ds) ? fmtSmartNum(st.ds) : '-', rowSpan: rows.length, styles: { halign: 'center', valign: 'middle' } } : null,
        isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '-',
        i === 0 ? { content: isFinite(st?.meanArea) ? fmt(st.meanArea, 4) : '-', rowSpan: rows.length, styles: { halign: 'right', valign: 'middle', fontStyle: 'bold' } } : null,
        i === 0 ? { content: isFinite(st?.rsdArea) ? `${fmt(st.rsdArea, 2)}%` : '-', rowSpan: rows.length, styles: { halign: 'center', valign: 'middle', fontStyle: 'bold' } } : null,
        isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 2) : '-',
        isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '-'
      ].filter(x => x !== null));
      sBody.push([
        { content: 'Rata-rata', colSpan: 6, styles: { halign: 'center', fontStyle: 'bold', fillColor: c.avgBg } },
        { content: isFinite(st?.meanTail) ? fmt(st.meanTail, 2) : '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: c.avgBg } },
        { content: isFinite(st?.meanPlates) ? fmt(st.meanPlates, 0) : '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: c.avgBg } }
      ]);
      doc.autoTable({
        startY: sStart,
        head: [['No.', 'Ws (mg)', 'Ds', 'Area Standar', 'Rata-rata', '%RSD', 'Tailing', 'Plates']],
        body: sBody,
        theme: 'grid',
        styles: { ...PDF_REPORT_SPEC.tableStyles },
        headStyles: { ...PDF_REPORT_SPEC.headStyles },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 20, halign: 'center' },
          2: { cellWidth: 20, halign: 'center' },
          3: { cellWidth: 30, halign: 'right' },
          4: { cellWidth: 30, halign: 'right' },
          5: { cellWidth: 22, halign: 'center' },
          6: { cellWidth: 24, halign: 'center' },
          7: { cellWidth: 26, halign: 'center' }
        },
        margin: { left: 14, right: 14 }
      });
      curY = doc.lastAutoTable.finalY + 5;
    });
  }

  // Visuals (Heatmap BU / Distribusi CU)
  const groupsList = res.groupResults || [];
  if (isMixed) {
    const firstBuGi = groupsList.findIndex(gr => (gr.groupType || res.cubuMode || cubu.mode) === 'BU');
    const firstCuGi = groupsList.findIndex(gr => (gr.groupType || res.cubuMode || cubu.mode) !== 'BU');
    if (firstBuGi >= 0) {
      const buImg = drawAssayCanvasChart(res, 620, 250, firstBuGi);
      if (buImg && typeof doc.addImage === 'function') {
        const chY = renderPdfSectionTitle(doc, curY, 'HEATMAP POSISI MIXER (BU)', 76);
        doc.addImage(buImg, 'PNG', 14, chY, 182, 72);
        curY = chY + 76;
      }
    }
    if (firstCuGi >= 0) {
      const cuImg = drawAssayCanvasChart(res, 620, 185, firstCuGi);
      if (cuImg && typeof doc.addImage === 'function') {
        const chY = renderPdfSectionTitle(doc, curY, 'DISTRIBUSI % KADAR UNIT (CU)', 56);
        doc.addImage(cuImg, 'PNG', 14, chY, 182, 52);
        curY = chY + 56;
      }
    }
  } else {
    const chartImg = drawAssayCanvasChart(res, 620, hasAnyBu ? 250 : 185);
    if (chartImg && typeof doc.addImage === 'function') {
      const chY = renderPdfSectionTitle(doc, curY, hasAnyBu ? 'HEATMAP POSISI MIXER (BU)' : 'DISTRIBUSI % KADAR UNIT (CU)', hasAnyBu ? 76 : 56);
      doc.addImage(chartImg, 'PNG', 14, chY, 182, hasAnyBu ? 72 : 52);
      curY = chY + (hasAnyBu ? 76 : 56);
    }
  }

  // *BU / *CU Unit Tables
  groupsList.forEach(gr => {
    const gIsBu = (gr.groupType || res.cubuMode || cubu.mode) === 'BU';
    const gIsWv = !gIsBu && cubu.cuMethod === 'wv';
    const st = gIsBu ? gr.buRes : gr.avRes;
    const gStart = renderPdfSectionTitle(doc, curY, `*${(gr.group.name || 'SAMPEL').toUpperCase()} [${gIsBu ? 'BU' : 'CU'}]`, 26);
    const colStyles = gIsBu
      ? { 0: { cellWidth: 58, halign: 'left' }, 1: { cellWidth: 46, halign: 'right' }, 2: { cellWidth: 38, halign: 'center' }, 3: { cellWidth: 40, halign: 'center', fontStyle: 'bold' } }
      : { 0: { cellWidth: 58, halign: 'left' }, 1: { cellWidth: 68, halign: 'right' }, 2: { cellWidth: 56, halign: 'center', fontStyle: 'bold' } };
    doc.autoTable({
      startY: gStart,
      head: [[{ content: gIsBu ? 'Posisi' : 'Unit', styles: { halign: 'left' } }, gIsWv ? 'Bobot (mg)' : 'Area', ...(gIsBu ? ['Wu (mg)'] : []), '% Kadar']],
      body: [
        ...gr.unitCells.map(cell => [
          gIsBu ? (cell.posKey || '-') : `Unit ${cell.unitNo}`,
          isFinite(cell.area) ? fmt(cell.area, gIsWv ? 2 : 4) : '-',
          ...(gIsBu ? [isFinite(cell.wu) ? fmt(cell.wu, 2) : '-'] : []),
          isFinite(cell.pctKadar) ? fmt(cell.pctKadar, 1) + '%' : '-'
        ]),
        [
          { content: `Rata-rata: ${fmt(gIsBu ? st?.avg : st?.mean, 1)}% · SD: ${fmt(st?.sd, 2)}% · %RSD: ${fmt(st?.rsd, 2)}%`, colSpan: gIsBu ? 3 : 2, styles: { fontStyle: 'bold', fillColor: c.avgBg, halign: 'left' } },
          { content: !gIsBu && isFinite(st?.avRounded) ? `AV = ${fmt(st.avRounded, 1)}` : (st?.pass === true ? 'MS' : (st?.pass === false ? 'TMS' : '-')), styles: { fontStyle: 'bold', fillColor: c.avgBg, halign: 'center' } }
        ]
      ],
      theme: 'grid',
      styles: { ...PDF_REPORT_SPEC.tableStyles },
      headStyles: { ...PDF_REPORT_SPEC.headStyles },
      columnStyles: colStyles,
      margin: { left: 14, right: 14 }
    });
    curY = doc.lastAutoTable.finalY + 5;
  });

  curY = renderPdfCriteriaTable(doc, curY, res.criteriaRows || []);
  renderPdfSignatureBlock(doc, curY, p.scientist || '');
  const prodFooter = `Laporan Analisa ${isMixed ? 'BU & CU' : (hasAnyBu ? 'BU' : 'CU')} - ${p.sampleName || 'Produk'}${p.sampleBatch ? ` (${p.sampleBatch})` : ''}`;
  applyPdfPageFooters(doc, { leftText: prodFooter });
  doc.save(`Laporan_BU_CU_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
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
  renderFolderStatus();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const res = computeAssayResults();
  const isMixed = Boolean(res.isMixedBuCu);
  const hasAnyBu = res.hasBu !== undefined ? Boolean(res.hasBu) : (cubu.mode === 'BU');
  const isOnlyWv = !hasAnyBu && cubu.cuMethod === 'wv';
  if (!S.model && !isOnlyWv) S.model = buildAssayModel();
  const baseGroups = res.groupResults || [];

  if (!baseGroups.length) {
    sendBox.append(h('div', { style: 'padding:16px;text-align:center;border:1px dashed var(--line);border-radius:10px;color:var(--muted);font-size:13px' },
      'Data BU atau CU belum tersedia. Lengkapi pada Langkah 1–3 terlebih dahulu.'));
    if ($('#btnExportNewSheet')) $('#btnExportNewSheet').disabled = true;
    if ($('#btnExportExistingSheet')) $('#btnExportExistingSheet').disabled = true;
    return;
  }

  S.includeGroup = S.includeGroup || {};
  baseGroups.forEach(gr => {
    if (S.includeGroup[gr.group.id] === undefined) S.includeGroup[gr.group.id] = true;
  });
  const selectedGroups = baseGroups.filter(gr => S.includeGroup[gr.group.id]);

  const headTxt = isMixed
    ? `Kelompok BU & CU (${selectedGroups.length}/${baseGroups.length} — Tab Mixing + CU & AV)`
    : (hasAnyBu
      ? `Kelompok BU ke Tab 'Mixing Awal' / 'Mixing Akhir ' (${selectedGroups.length}/${baseGroups.length})`
      : `Kelompok CU ke Tab 'Content Uniformity' + 'AV' (${selectedGroups.length}/${baseGroups.length})`);

  sendBox.append(
    h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
      h('b', { style: 'font-size:13.5px' }, headTxt),
      (res.missingParams && res.missingParams.length)
        ? h('span', { class: 'badge warn' }, `${res.missingParams.length} parameter belum diisi`)
        : h('span', { class: 'badge ok' }, 'Parameter Lengkap')
    ),
    h('div', { style: 'display:flex;flex-direction:column;gap:6px' },
      baseGroups.map(gr => {
        const gIsBu = (gr.groupType || res.cubuMode || cubu.mode) === 'BU';
        const st = gIsBu ? gr.buRes : gr.avRes;
        const ok = gIsBu ? gr.buRes?.pass === true : gr.avRes?.pass === true;
        const lblVal = gIsBu
          ? (isFinite(st?.avg) ? `Avg ${fmt(st.avg, 1)}% · SD ${fmt(st.sd, 2)}%` : 'Menunggu parameter')
          : (isFinite(st?.avRounded) ? `Avg ${fmt(st.mean, 1)}% · AV ${fmt(st.avRounded, 1)}` : 'Menunggu data');
        return h('label', { style: 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);cursor:pointer;flex-wrap:wrap' },
          h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
            h('input', { type: 'checkbox', checked: Boolean(S.includeGroup[gr.group.id]), onchange: e => { S.includeGroup[gr.group.id] = e.target.checked; renderSend(); } }),
            h('span', { class: 'badge small ' + (gIsBu ? 'info' : 'ok') }, gIsBu ? 'BU' : 'CU'),
            h('b', null, gr.group.name),
            h('span', { class: 'small muted' }, `(${gr.unitCells.length} data)`)
          ),
          h('span', { class: 'badge small ' + (ok ? 'ok' : (st?.pass === false ? 'err' : 'warn')) }, lblVal)
        );
      })
    )
  );

  const canRun = connAvailable() && !S.busy && selectedGroups.length > 0;
  if ($('#btnExportNewSheet')) {
    $('#btnExportNewSheet').disabled = !canRun;
    $('#btnExportNewSheet').textContent = isMixed
      ? 'Buat Google Sheet Baru (Tab Mixing BU + CU & AV)'
      : (hasAnyBu ? 'Buat Google Sheet Baru (Tab Mixing BU)' : 'Buat Google Sheet Baru (Tab CU & AV)');
  }
  if ($('#btnExportExistingSheet')) $('#btnExportExistingSheet').disabled = !canRun;

  const hint = $('#sendHint');
  if (hint) {
    if (!connAvailable()) hint.textContent = 'Hubungkan layanan Google pada kartu Koneksi di bawah untuk mengaktifkan tombol ekspor.';
    else if (!selectedGroups.length) hint.textContent = 'Centang minimal 1 kelompok sampel untuk diekspor.';
    else hint.textContent = '';
  }
  if (typeof renderExportedList === 'function') renderExportedList();
}

async function copySheetFromTemplate(spreadsheetId, srcSheetId) {
  if (!S.backendUrl && !S.gasUrl && typeof ensureToken === 'function') {
    const token = await ensureToken();
    const resp = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(CONFIG.masterTemplate)}/sheets/${encodeURIComponent(String(srcSheetId))}:copyTo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ destinationSpreadsheetId: spreadsheetId })
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(json?.error?.message || `HTTP ${resp.status}`);
    return json;
  }
  return await call(SHEETS, 'copy_sheet_to', {
    sourceSpreadsheetId: CONFIG.masterTemplate,
    sourceSheetId: srcSheetId,
    destinationSpreadsheetId: spreadsheetId
  });
}

async function ensureTabFromMasterTemplate(spreadsheetId, targetSheets, masterSheetCache, matchPredicate, desiredTitle, { allowAutoCopy = true, templatePredicate = null } = {}) {
  const existing = targetSheets.find(s => matchPredicate(String(s.properties?.title || '').trim().toLowerCase()));
  if (existing) return { sheet: existing, created: false, fromScratch: false };
  if (!allowAutoCopy) return null;

  const tplPred = templatePredicate || matchPredicate;
  const usedTitles = new Set(targetSheets.map(s => String(s.properties?.title || '').trim().toLowerCase()));
  let finalTitle = String(desiredTitle || 'Sheet').trim();
  const keepTrailingSpace = /\s$/.test(String(desiredTitle || ''));
  if (usedTitles.has(finalTitle.toLowerCase())) {
    finalTitle = sanitizeSheetTabName(finalTitle, usedTitles);
  } else if (keepTrailingSpace) {
    finalTitle = String(desiredTitle);
  }

  let srcSheet = null;
  if (CONFIG.masterTemplate) {
    if (!masterSheetCache.sheets) {
      assertTemplate(CONFIG.masterTemplate);
      const msp = await call(SHEETS, 'get_spreadsheet', {
        spreadsheetId: CONFIG.masterTemplate,
        fields: ['sheets.properties(sheetId,title)']
      });
      masterSheetCache.sheets = msp?.sheets || [];
    }
    srcSheet = masterSheetCache.sheets.find(s => tplPred(String(s.properties?.title || '').trim().toLowerCase())) || null;
  }

  if (srcSheet) {
    log(`Tab "${finalTitle.trim()}" belum ada di file tujuan — menyalin dari Master Template…`, 'i');
    try {
      const existingIds = new Set(targetSheets.map(s => s.properties?.sheetId));
      const copied = await copySheetFromTemplate(spreadsheetId, srcSheet.properties.sheetId);
      let newSheetId = copied?.sheetId ?? copied?.properties?.sheetId;
      if (newSheetId == null) {
        const sp2 = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
        const added = (sp2?.sheets || []).find(s => !existingIds.has(s.properties?.sheetId));
        newSheetId = added?.properties?.sheetId;
      }
      if (newSheetId == null) throw new Error(`Gagal mendapatkan sheetId baru saat menyalin tab "${finalTitle.trim()}".`);
      await call(SHEETS, 'update_spreadsheet', {
        spreadsheetId,
        requests: [{ updateSheetProperties: { properties: { sheetId: newSheetId, title: finalTitle }, fields: 'title' } }]
      });
      const entry = { properties: { sheetId: newSheetId, title: finalTitle } };
      targetSheets.push(entry);
      return { sheet: entry, created: true, fromScratch: false };
    } catch (err) {
      const msg = String(err?.message || err || '');
      const isAuthOrPermErr = /belum terhubung|unauthenticated|401|ditolak|permission|access|forbidden|403|kedaluwarsa|api_key|quota/i.test(msg);
      const isUnsupportedCopy = /tidak dikenali|unknown|unsupported|not found|404|405/i.test(msg);
      if (isAuthOrPermErr || !isUnsupportedCopy) throw err;
      log(`copy_sheet_to tidak tersedia (${msg}) — membuat tab "${finalTitle.trim()}" baru…`, 'w');
    }
  }

  const addRes = await call(SHEETS, 'update_spreadsheet', {
    spreadsheetId,
    requests: [{ addSheet: { properties: { title: finalTitle } } }]
  });
  let newSheetId = addRes?.replies?.[0]?.addSheet?.properties?.sheetId;
  if (newSheetId == null) {
    const sp2 = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
    const added = (sp2?.sheets || []).find(s => String(s.properties?.title || '').trim().toLowerCase() === finalTitle.trim().toLowerCase());
    newSheetId = added?.properties?.sheetId;
  }
  const entry = { properties: { sheetId: newSheetId, title: finalTitle } };
  targetSheets.push(entry);
  return { sheet: entry, created: true, fromScratch: true };
}

async function populateMasterKadarTab(spreadsheetId, res, opts = {}) {
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['properties.title', 'properties.locale', 'sheets.properties(sheetId,title)'] });
  const sheetLocale = sp?.properties?.locale || 'en_US';
  const { fArgSep, fNum, fExpr, fValOrExpr } = makeSheetFormulaHelpers(sheetLocale);
  const sheets = [...(sp?.sheets || [])];
  const updates = [];
  const keptSheetIds = new Set();
  const writtenTabs = [];
  const createdTabs = [];
  const masterSheetCache = { sheets: null };
  const potEff = isFinite(res.pot?.pEff) ? res.pot.pEff * (res.pot?.mrFactor || 1) : 100;
  const firstStd = S.model?.stdSets?.[0];
  const firstStdSt = firstStd ? res.stdStatsMap[firstStd.id] : null;
  const coverSheet = sheets.find(s => s.properties.title.trim().toLowerCase() === 'cover');

  const incMap = S.includeGroup || {};
  const allGroups = res.groupResults || [];
  const groups = allGroups.filter(gr => incMap[gr.group.id] !== false);
  if (!groups.length) {
    throw new Error('Tidak ada kelompok sampel yang dipilih untuk diekspor.');
  }

  const allowAutoCopy = !opts.isNewCopy;
  const usedTitles = new Set(sheets.map(s => String(s.properties?.title || '').trim().toLowerCase()));
  const planned = [];
  let buIdx = 0;
  let cuIdx = 0;
  const usedBuKeys = new Set();
  const usedCuKeys = new Set();

  for (let gi = 0; gi < groups.length; gi++) {
    const gr = groups[gi];
    const gIsBu = (gr.groupType || res.cubuMode || cubu.mode) === 'BU';
    if (gIsBu) {
      const subIdx = buIdx++;
      const allowCopyHere = allowAutoCopy || subIdx >= 2;
      let targetKey, desiredTitle, templateKey;
      if (subIdx >= 2) {
        templateKey = 'mixing awal';
        desiredTitle = sanitizeSheetTabName(`Mixing ${gr.group.name}`, new Set([...usedTitles]));
        targetKey = desiredTitle.trim().toLowerCase();
      } else {
        const isAkhir = (/akhir|final/i.test(gr.group.name) && !usedBuKeys.has('mixing akhir')) || (subIdx === 1 && usedBuKeys.has('mixing awal'));
        targetKey = isAkhir ? 'mixing akhir' : 'mixing awal';
        templateKey = targetKey;
        desiredTitle = isAkhir ? 'Mixing Akhir ' : 'Mixing Awal';
        usedBuKeys.add(targetKey);
      }
      const ensured = await ensureTabFromMasterTemplate(
        spreadsheetId, sheets, masterSheetCache,
        t => t === targetKey,
        desiredTitle,
        { allowAutoCopy: allowCopyHere, templatePredicate: t => t === templateKey }
      );
      if (!ensured || !ensured.sheet) continue;
      usedTitles.add(String(ensured.sheet.properties.title || '').trim().toLowerCase());
      keptSheetIds.add(ensured.sheet.properties.sheetId);
      if (ensured.created) createdTabs.push(ensured.sheet.properties.title.trim());
      planned.push({ kind: 'BU', gr, gi, subIdx, sheet: ensured.sheet, fromScratch: ensured.fromScratch });
    } else {
      const subIdx = cuIdx++;
      const allowCopyHere = allowAutoCopy || subIdx >= 2;
      let isCoat = false;
      let cuMatchPred, cuTplPred, cuDesiredTitle, avMatchPred, avTplPred, avDesiredTitle;
      if (subIdx >= 2) {
        cuDesiredTitle = sanitizeSheetTabName(`CU ${gr.group.name}`, new Set([...usedTitles]));
        const cuKey = cuDesiredTitle.trim().toLowerCase();
        cuMatchPred = t => t === cuKey;
        cuTplPred = t => t === 'content uniformity core';
        avDesiredTitle = sanitizeSheetTabName(`AV ${gr.group.name}`, new Set([...usedTitles, cuKey]));
        const avKey = avDesiredTitle.trim().toLowerCase();
        avMatchPred = t => t === avKey;
        avTplPred = t => t === 'av core';
      } else {
        isCoat = (/coat|salut/i.test(gr.group.name) && !usedCuKeys.has('content uniformity coat')) || (subIdx === 1 && usedCuKeys.has('content uniformity core'));
        const primaryCu = isCoat ? 'content uniformity coat' : 'content uniformity core';
        const primaryAv = isCoat ? 'av coat' : 'av core';
        usedCuKeys.add(primaryCu);
        cuMatchPred = t => t === primaryCu;
        cuTplPred = t => t === primaryCu;
        cuDesiredTitle = isCoat ? 'Content Uniformity Coat' : 'Content Uniformity Core';
        avMatchPred = t => t === primaryAv;
        avTplPred = t => t === primaryAv;
        avDesiredTitle = isCoat ? 'AV Coat' : 'AV Core';
      }
      const cuEnsured = await ensureTabFromMasterTemplate(
        spreadsheetId, sheets, masterSheetCache, cuMatchPred, cuDesiredTitle,
        { allowAutoCopy: allowCopyHere, templatePredicate: cuTplPred }
      );
      if (!cuEnsured || !cuEnsured.sheet) continue;
      usedTitles.add(String(cuEnsured.sheet.properties.title || '').trim().toLowerCase());
      keptSheetIds.add(cuEnsured.sheet.properties.sheetId);
      if (cuEnsured.created) createdTabs.push(cuEnsured.sheet.properties.title.trim());

      const avEnsured = await ensureTabFromMasterTemplate(
        spreadsheetId, sheets, masterSheetCache, avMatchPred, avDesiredTitle,
        { allowAutoCopy: allowCopyHere, templatePredicate: avTplPred }
      );
      if (avEnsured && avEnsured.sheet) {
        usedTitles.add(String(avEnsured.sheet.properties.title || '').trim().toLowerCase());
        keptSheetIds.add(avEnsured.sheet.properties.sheetId);
        if (avEnsured.created) createdTabs.push(avEnsured.sheet.properties.title.trim());
      }
      planned.push({ kind: 'CU', gr, gi, subIdx, isCoat, sheet: cuEnsured.sheet, fromScratch: cuEnsured.fromScratch, avSheet: avEnsured?.sheet || null });
    }
  }

  if (!planned.length) {
    throw new Error('Tidak ada tab target BU / CU yang ditemukan atau berhasil disalin dari Master Template.');
  }

  if (opts.isNewCopy && keptSheetIds.size > 0) {
    const delReqs = sheets.filter(s => !keptSheetIds.has(s.properties.sheetId)).map(s => ({ deleteSheet: { sheetId: s.properties.sheetId } }));
    if (delReqs.length) await call(SHEETS, 'update_spreadsheet', { spreadsheetId, requests: delReqs });
  }

  for (const job of planned) {
    const { gr, gi, subIdx, sheet, fromScratch } = job;
    const grpStd = (S.model?.stdSets || []).find(s => s.id === gr.group.stdId) || firstStd;
    const grpStdSt = grpStd ? res.stdStatsMap[grpStd.id] : firstStdSt;
    const tabTitle = sheet.properties.title;
    const sheetId = sheet.properties.sheetId;
    writtenTabs.push(tabTitle.trim());

    if (job.kind === 'BU') {
      if (fromScratch) {
        updates.push(
          { range: `${quoteTab(tabTitle)}!A1`, values: [['LAPORAN ANALISA']] },
          { range: `${quoteTab(tabTitle)}!A6:A7`, values: [['Tanggal Analisa'], ['Scientist AD']] },
          { range: `${quoteTab(tabTitle)}!A9:F14`, values: [
            ['Informasi Standar', '', '', '', 'Informasi Sampel', ''],
            ['Nama', '', '', '', 'Nama', ''],
            ['No. LSA', '', '', '', 'Batch No.', ''],
            ['Potensi', '', '', '', 'Manufacturing date', ''],
            ['Expired Date', '', '', '', 'Expired date', ''],
            ['Manufacturer', '', '', '', 'Manufacturer', '']
          ] },
          { range: `${quoteTab(tabTitle)}!A16:I17`, values: [
            ['*STANDAR', '', '', '', '', '', '', '', ''],
            ['No.', 'Ws (mg)', 'Ds', 'Area Standar', 'Rata-Rata Area Standar', 'SD', '%RSD', 'Tailing Factor', 'Theoretical Plates']
          ] },
          { range: `${quoteTab(tabTitle)}!A25:L26`, values: [
            ['*SAMPEL', '', '', '', '', '', '', '', '', '', '', ''],
            ['Titik Sampling', 'Area Sampel', 'Ws (mg)', 'W vial + isi', 'W vial kosong', 'Wu (mg)', 'Avg. Wt', 'Ds', 'Du', 'L', 'P', '%Kadar']
          ] }
        );
      }

      updates.push(
        { range: `${quoteTab(tabTitle)}!A3`, values: [[`BLEND UNIFORMITY ${(p.sampleName || 'PRODUK').toUpperCase()} (${gr.group.name})`]] },
        { range: `${quoteTab(tabTitle)}!B6:B7`, values: [[`: ${p.analysisDate || '-'}`], [`: ${p.scientist || '-'}`]] },
        { range: `${quoteTab(tabTitle)}!B10:B14`, values: [[p.stdName || '-'], [p.stdLsa || '-'], [res.pot?.displayStr || '-'], [p.stdEd || '-'], [p.stdManufacturer || '-']] },
        { range: `${quoteTab(tabTitle)}!F10:F14`, values: [[p.sampleName || '-'], [p.sampleBatch || '-'], [p.sampleMfgDate || '-'], [p.sampleEd || '-'], [p.sampleManufacturer || '-']] }
      );

      const nStd = grpStd ? Math.max(5, grpStd.stdRows.length) : 5;
      const stdShift = Math.max(0, nStd - 5);
      const stdAvgR = 23 + stdShift;
      if (stdShift > 0 && !fromScratch) {
        await call(SHEETS, 'update_spreadsheet', {
          spreadsheetId,
          requests: [{ insertDimension: { range: { sheetId, dimension: 'ROWS', startIndex: 21, endIndex: 21 + stdShift }, inheritFromBefore: true } }]
        });
      }
      if (grpStd && grpStdSt) {
        const endS = 17 + nStd;
        const stdRows = [];
        for (let i = 0; i < nStd; i++) {
          const r = grpStd.stdRows[i];
          if (i === 0) stdRows.push([1, grpStdSt.ws || '', fValOrExpr(grpStdSt.dsRaw || grpStdSt.ds), r?.area ?? '', fExpr(`=AVERAGE(D18:D${endS})`), fExpr(`=STDEV(D18:D${endS})`), fExpr(`=F18/E18*100`), r?.tail ?? '', r?.plates ?? '']);
          else stdRows.push([i + 1, '', '', r?.area ?? '', '', '', '', r?.tail ?? '', r?.plates ?? '']);
        }
        updates.push(
          { range: `${quoteTab(tabTitle)}!A18:I${endS}`, values: stdRows },
          { range: `${quoteTab(tabTitle)}!A${stdAvgR}`, values: [['Rata-rata']] },
          { range: `${quoteTab(tabTitle)}!H${stdAvgR}:I${stdAvgR}`, values: [[fExpr(`=AVERAGE(H18:H${endS})`), fExpr(`=AVERAGE(I18:I${endS})`)]] }
        );
      }

      const startR = 27 + stdShift;
      const nSmp = Math.max(1, gr.unitCells.length);
      const smpShift = Math.max(0, nSmp - 10);
      if (smpShift > 0 && !fromScratch) {
        await call(SHEETS, 'update_spreadsheet', {
          spreadsheetId,
          requests: [{ insertDimension: { range: { sheetId, dimension: 'ROWS', startIndex: startR + 9, endIndex: startR + 9 + smpShift }, inheritFromBefore: true } }]
        });
      }
      const sampleRows = gr.unitCells.map((c, ci) => {
        const rn = startR + ci;
        const wuCell = cubu.buWeighMode === 'vial_tare' ? fExpr(`=D${rn}-E${rn}`) : (isFinite(c.wu) ? c.wu : '');
        const fL = fExpr(`=(B${rn}/$E$18)*($C$${startR}/F${rn})*($I$${startR}/$H$${startR})*($G$${startR}/$J$${startR})*$K$${startR}`);
        return [
          c.posKey || `Pos ${ci + 1}`,
          isFinite(c.area) ? c.area : '',
          ci === 0 ? (grpStdSt?.ws || '') : '',
          isFinite(c.gross) ? c.gross : '',
          isFinite(c.tare) ? c.tare : '',
          wuCell,
          ci === 0 ? fNum(gr.avgWt) : '',
          ci === 0 ? fValOrExpr(grpStdSt?.dsRaw || grpStdSt?.ds || p.defaultDs) : '',
          ci === 0 ? fNum(gr.du) : '',
          ci === 0 ? fNum(gr.L) : '',
          ci === 0 ? fNum(potEff) : '',
          fL
        ];
      });
      const endR = startR + Math.max(0, sampleRows.length - 1);
      updates.push({ range: `${quoteTab(tabTitle)}!A${startR}:L${endR}`, values: sampleRows });
      if (sampleRows.length < 10) {
        const blanks = Array.from({ length: 10 - sampleRows.length }, () => Array(12).fill(''));
        updates.push({ range: `${quoteTab(tabTitle)}!A${endR + 1}:L${startR + 9}`, values: blanks });
      }
      const avgR = startR + Math.max(10, sampleRows.length);
      const sdR = avgR + 1;
      updates.push({
        range: `${quoteTab(tabTitle)}!A${avgR}:L${avgR + 2}`,
        values: [
          ['Rata-rata', '', '', '', '', '', '', '', '', '', '', fExpr(`=AVERAGE(L${startR}:L${endR})`)],
          ['SD', '', '', '', '', '', '', '', '', '', '', fExpr(`=STDEV(L${startR}:L${endR})`)],
          ['%RSD', '', '', '', '', '', '', '', '', '', '', fExpr(`=L${sdR}/L${avgR}*100`)]
        ]
      });

      const critR = avgR + 6;
      const platesLim = toNum(p.critPlatesMin) || 2000;
      const tailLim = toNum(p.critTailMax) || 2.0;
      const rsdLim = toNum(p.critRsdMax) || 2.0;
      const buSdLim = toNum(cubu.buCrit?.sdMax) || 3.0;
      if (fromScratch) {
        updates.push({
          range: `${quoteTab(tabTitle)}!A${critR - 2}:E${critR + 3}`,
          values: [
            ['Kriteria Penerimaan', '', '', '', ''],
            ['Komponen', 'Parameter', 'Hasil', 'Kriteria penerimaan', 'Kesimpulan'],
            ['Standar', 'Theoretical plates', '', '', ''],
            ['', 'Tailing Factor', '', '', ''],
            ['', 'RSD', '', '', ''],
            ['Sampel', 'SD', '', '', '']
          ]
        });
      }
      updates.push({
        range: `${quoteTab(tabTitle)}!C${critR}:E${critR + 3}`,
        values: [
          [fExpr(`=I${stdAvgR}`), `NLT ${platesLim}`, fExpr(`=IF(ISNUMBER(I${stdAvgR})${fArgSep}IF(I${stdAvgR}>=${fNum(platesLim)}${fArgSep}"Memenuhi Syarat"${fArgSep}"Tidak Memenuhi Syarat")${fArgSep}"Belum Lengkap")`)],
          [fExpr(`=H${stdAvgR}`), `NMT ${tailLim}`, fExpr(`=IF(ISNUMBER(H${stdAvgR})${fArgSep}IF(H${stdAvgR}<=${fNum(tailLim)}${fArgSep}"Memenuhi Syarat"${fArgSep}"Tidak Memenuhi Syarat")${fArgSep}"Belum Lengkap")`)],
          [fExpr(`=G18/100`), `NMT ${rsdLim}%`, fExpr(`=IF(ISNUMBER(G18)${fArgSep}IF(G18<=${fNum(rsdLim)}${fArgSep}"Memenuhi Syarat"${fArgSep}"Tidak Memenuhi Syarat")${fArgSep}"Belum Lengkap")`)],
          [fExpr(`=L${sdR}/100`), `SD ≤ ${buSdLim}%`, fExpr(`=IF(ISNUMBER(L${sdR})${fArgSep}IF(L${sdR}<=${fNum(buSdLim)}${fArgSep}"Memenuhi Syarat"${fArgSep}"Tidak Memenuhi Syarat")${fArgSep}"Belum Lengkap")`)],
        ]
      });
      if (p.scientist) {
        updates.push({ range: `${quoteTab(tabTitle)}!A${avgR + 15}`, values: [[p.scientist]] });
      }
      if (!opts.isNewCopy && coverSheet && subIdx === 0) {
        const ct = coverSheet.properties.title;
        updates.push(
          { range: `${quoteTab(ct)}!B3:B7`, values: [[`: ${p.sampleName || '-'}`], [`: ${p.sampleBatch || '-'}`], [`: ${p.projectName || '-'}`], [`: ${p.analysisDate || '-'}`], [`: ${p.methodRef || '-'}`]] },
          { range: `${quoteTab(ct)}!C13`, values: [[`Avg ${fmt(gr.buRes?.avg, 1)}% · SD ${fmt(gr.buRes?.sd, 2)}%`]] },
          { range: `${quoteTab(ct)}!E13`, values: [[`SD ≤ ${cubu.buCrit.sdMax || '3.0'}%`]] }
        );
      }
    } else {
      const cuTitle = tabTitle;
      const avTab = job.avSheet;
      const isCoat = job.isCoat;
      if (fromScratch) {
        updates.push(
          { range: `${quoteTab(cuTitle)}!A1`, values: [['LAPORAN ANALISA']] },
          { range: `${quoteTab(cuTitle)}!A6:A7`, values: [['Tanggal Analisa'], ['Scientist AD']] },
          { range: `${quoteTab(cuTitle)}!A10:E15`, values: [
            ['Informasi Standar', '', '', 'Informasi Sampel', ''],
            ['Nama', '', '', 'Nama', ''],
            ['No. LSA', '', '', 'Batch No.', ''],
            ['Potensi', '', '', 'Manufacturing date', ''],
            ['Expired Date', '', '', 'Expired date', ''],
            ['Manufacturer', '', '', 'Manufacturer', '']
          ] },
          { range: `${quoteTab(cuTitle)}!A18:H19`, values: [
            ['*STANDAR', '', '', '', '', '', '', ''],
            ['No.', 'Ws (mg)', 'Ds', 'Area', 'Rata-Rata Area Standar', 'SD', '%RSD', 'Tailing Factor']
          ] },
          { range: `${quoteTab(cuTitle)}!A27:H28`, values: [
            [`*${gr.group.name.toUpperCase()}`, '', '', '', '', '', '', ''],
            ['No', cubu.cuMethod === 'wv' ? 'Bobot Netto (mg)' : 'Area Sampel', 'Ws (mg)', 'Ds', 'Du', 'L', 'P', '%Kadar']
          ] }
        );
      }

      updates.push(
        { range: `${quoteTab(cuTitle)}!A3`, values: [[`CONTENT UNIFORMITY ${(p.sampleName || 'PRODUK').toUpperCase()} (${gr.group.name})`]] },
        { range: `${quoteTab(cuTitle)}!B6:B7`, values: [[`: ${p.analysisDate || '-'}`], [`: ${p.scientist || '-'}`]] },
        { range: `${quoteTab(cuTitle)}!B11:B15`, values: [[p.stdName || '-'], [p.stdLsa || '-'], [res.pot?.displayStr || '-'], [p.stdEd || '-'], [p.stdManufacturer || '-']] },
        { range: `${quoteTab(cuTitle)}!E11:E15`, values: [[p.sampleName || '-'], [p.sampleBatch || '-'], [p.sampleMfgDate || '-'], [p.sampleEd || '-'], [p.sampleManufacturer || '-']] }
      );

      const nStd = (grpStd && grpStdSt && cubu.cuMethod !== 'wv') ? Math.max(5, grpStd.stdRows.length) : 5;
      const stdShift = (grpStd && grpStdSt && cubu.cuMethod !== 'wv') ? Math.max(0, nStd - 5) : 0;
      const stdAvgR = 25 + stdShift;
      if (stdShift > 0 && !fromScratch) {
        await call(SHEETS, 'update_spreadsheet', {
          spreadsheetId,
          requests: [{ insertDimension: { range: { sheetId, dimension: 'ROWS', startIndex: 23, endIndex: 23 + stdShift }, inheritFromBefore: true } }]
        });
      }
      if (grpStd && grpStdSt && cubu.cuMethod !== 'wv') {
        const endS = 19 + nStd;
        const stdRows = [];
        for (let i = 0; i < nStd; i++) {
          const r = grpStd.stdRows[i];
          if (i === 0) stdRows.push([1, grpStdSt.ws || '', fValOrExpr(grpStdSt.dsRaw || grpStdSt.ds), r?.area ?? '', fExpr(`=AVERAGE(D20:D${endS})`), fExpr(`=STDEV(D20:D${endS})`), fExpr(`=F20/E20*100`), r?.tail ?? '']);
          else stdRows.push([i + 1, '', '', r?.area ?? '', '', '', '', r?.tail ?? '']);
        }
        updates.push(
          { range: `${quoteTab(cuTitle)}!A20:H${endS}`, values: stdRows },
          { range: `${quoteTab(cuTitle)}!A${stdAvgR}`, values: [['Rata-rata']] },
          { range: `${quoteTab(cuTitle)}!H${stdAvgR}`, values: [[fExpr(`=AVERAGE(H20:H${endS})`)]] }
        );
      }

      const startR = 29 + stdShift;
      const nSmp = Math.max(1, gr.unitCells.length);
      const smpShift = Math.max(0, nSmp - 10);
      if (smpShift > 0 && !fromScratch) {
        await call(SHEETS, 'update_spreadsheet', {
          spreadsheetId,
          requests: [{ insertDimension: { range: { sheetId, dimension: 'ROWS', startIndex: startR + 9, endIndex: startR + 9 + smpShift }, inheritFromBefore: true } }]
        });
      }
      const sampleRows = gr.unitCells.map((c, ci) => {
        const rn = startR + ci;
        if (cubu.cuMethod === 'wv') {
          return [c.unitNo || (ci + 1), isFinite(c.area) ? c.area : '', ci === 0 ? fExpr(`=AVERAGE(B${startR}:B${startR + gr.unitCells.length - 1})`) : '', ci === 0 ? fNum(toNum(cubu.wvAssayPct) || 100) : '', '', '', '', fExpr(`=B${rn}*$D$${startR}/$C$${startR}`)];
        }
        const fH = fExpr(`=(B${rn}/$E$20)*($B$20/$F$${startR})*($E$${startR}/$D$${startR})*$G$${startR}`);
        return [c.unitNo || (ci + 1), isFinite(c.area) ? c.area : '', ci === 0 ? (grpStdSt?.ws || '') : '', ci === 0 ? fValOrExpr(grpStdSt?.dsRaw || grpStdSt?.ds || p.defaultDs) : '', ci === 0 ? fNum(gr.du) : '', ci === 0 ? fNum(gr.L) : '', ci === 0 ? fNum(potEff) : '', fH];
      });
      const endR = startR + Math.max(0, sampleRows.length - 1);
      updates.push({ range: `${quoteTab(cuTitle)}!A${startR}:H${endR}`, values: sampleRows });
      if (sampleRows.length < 10) {
        const blanks = Array.from({ length: 10 - sampleRows.length }, () => Array(8).fill(''));
        updates.push({ range: `${quoteTab(cuTitle)}!A${endR + 1}:H${startR + 9}`, values: blanks });
      }
      const avgR = startR + Math.max(10, sampleRows.length);
      const sdR = avgR + 1;
      updates.push({
        range: `${quoteTab(cuTitle)}!A${avgR}:H${avgR + 2}`,
        values: [
          ['Rata-rata', '', '', '', '', '', '', fExpr(`=AVERAGE(H${startR}:H${endR})`)],
          ['SD', '', '', '', '', '', '', fExpr(`=STDEV(H${startR}:H${endR})`)],
          ['%RSD', '', '', '', '', '', '', fExpr(`=H${sdR}/H${avgR}*100`)]
        ]
      });

      const critAvRow = sdR + (isCoat ? 9 : 8);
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
        updates.push({
          range: `${quoteTab(cuTitle)}!C${critAvRow}:E${critAvRow}`,
          values: [[
            fExpr(`='${avT}'!${critAvCell}`),
            `AV ≤ ${L1}`,
            fExpr(`=IF(ISNUMBER('${avT}'!${critAvCell})${fArgSep}IF('${avT}'!${critAvCell}<(${fNum(L1)}+0.05)${fArgSep}"Memenuhi Syarat"${fArgSep}"Tidak Memenuhi Syarat")${fArgSep}"Belum Lengkap")`)
          ]]
        });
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

  if (!writtenTabs.length || !updates.length) {
    throw new Error('Tidak ada tab target yang berhasil ditulis ke spreadsheet tujuan.');
  }
  await call(SHEETS, 'batch_update_values', { spreadsheetId, data: updates });
  return {
    tabTitle: writtenTabs.join(', '),
    writtenTabs,
    createdTabs,
    spreadsheetTitle: sp?.properties?.title || ''
  };
}

async function executeSheetsExport(mode) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const cubu = ensureCubuCfg(p);
  if (S.busy) return;
  S.busy = true;
  const wrap = $('#exportProgressWrap'), bar = $('#exportProgressBar'), lbl = $('#exportProgressLabel'), pct = $('#exportProgressPct');
  const setP = (v, t, isErr = false) => {
    if (typeof updateExportProgress === 'function') { updateExportProgress(v, t, isErr); return; }
    if (wrap) wrap.style.display = 'block';
    if (bar) { bar.style.width = `${v}%`; bar.style.background = isErr ? 'var(--err)' : 'linear-gradient(90deg,var(--accent),#38bdf8)'; }
    if (lbl) { lbl.textContent = t; lbl.style.color = isErr ? 'var(--err)' : 'var(--accent)'; }
    if (pct) pct.textContent = `${v}%`;
  };
  setP(20, 'Menyiapkan ekspor BU dan CU…');
  try {
    let targetId = '';
    const modeTitle = res.isMixedBuCu ? 'BU & CU' : (res.hasBu ? 'BU' : 'CU');
    const title = `Laporan ${modeTitle} - ${p.sampleName || 'Produk'}`;
    if (mode === 'existing') {
      const raw = ($('#existingSheetInput')?.value || '').trim();
      const extracted = typeof extractSheetId === 'function' ? extractSheetId(raw) : '';
      const m = raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
      targetId = extracted || (m ? m[1] : raw);
      if (!targetId) throw new Error('Tempel link atau ID Spreadsheet tujuan terlebih dahulu pada kotak Opsi 2.');
      if ((typeof MASTER_TEMPLATE_IDS !== 'undefined' && MASTER_TEMPLATE_IDS.has(targetId))
        || (typeof READONLY_SHEET_IDS !== 'undefined' && READONLY_SHEET_IDS.has(targetId))
        || (typeof isStdDbId === 'function' && isStdDbId(targetId))) {
        throw new Error('DITOLAK: Spreadsheet Master Template dan Database RS/WS dilindungi dari penulisan langsung. Gunakan Opsi 1 atau tempelkan file salinan milik produk.');
      }
      markCreated(targetId);
      assertWritable(targetId);
      setP(50, 'Memeriksa tab tujuan & menyalin template bila belum ada…');
      const out = await populateMasterKadarTab(targetId, res, { isNewCopy: false });
      const docUrl = `https://docs.google.com/spreadsheets/d/${targetId}/edit`;
      const docTitle = `Pembaruan ${out.tabTitle} — ${out.spreadsheetTitle || p.sampleName || 'Produk'}`;
      S.exportedSheets = (S.exportedSheets || []).filter(it => it && it.id !== targetId);
      S.exportedSheets.unshift({ id: targetId, title: docTitle, url: docUrl, ts: Date.now() });
      lsSet('andev_bucu_sheets', JSON.stringify(S.exportedSheets.slice(0, 20)));
      if (out.createdTabs && out.createdTabs.length) {
        log(`Berhasil! Tab ditambahkan dari Master Template: ${out.createdTabs.join(', ')} · Diperbarui: ${out.tabTitle}`, 'o');
      } else {
        log(`Berhasil memperbarui tab: ${out.tabTitle}`, 'o');
      }
    } else {
      assertTemplate(CONFIG.masterTemplate);
      setP(40, `Menyalin Master Template → "${title}"…`);
      const cp = await call(DRIVE, 'copy_file', { fileId: CONFIG.masterTemplate, title, parentId: S.outputFolderId || CONFIG.outputFolder });
      targetId = cp.id;
      markCreated(targetId);
      setP(70, 'Mengisi data, rumus aktif, dan Kriteria Penerimaan…');
      await populateMasterKadarTab(targetId, res, { isNewCopy: true });
      S.exportedSheets = (S.exportedSheets || []).filter(it => it && it.id !== targetId);
      S.exportedSheets.unshift({ id: targetId, title, url: `https://docs.google.com/spreadsheets/d/${targetId}/edit`, ts: Date.now() });
      lsSet('andev_bucu_sheets', JSON.stringify(S.exportedSheets.slice(0, 20)));
      log(`Spreadsheet baru berhasil dibuat: ${title}`, 'o');
    }
    setP(100, 'Selesai!');
    if (typeof renderExportedList === 'function') renderExportedList();
  } catch (err) {
    const msg = typeof errMsg === 'function' ? errMsg(err) : (err?.message || String(err));
    setP(100, `GAGAL: ${msg}`, true);
    log(`GAGAL ekspor: ${msg}`, 'e');
    const hint = $('#sendHint');
    if (hint) hint.textContent = `Gagal ekspor: ${msg}`;
    if (typeof askNotice === 'function') await askNotice(msg, 'Ekspor Google Sheets Gagal');
  } finally {
    S.busy = false;
    renderSend();
  }
}

// ==================== SESSION JSON SAVE / LOAD & BRIDGE BUGFIX ====================
function saveSessionJson() {
  const payload = {
    module: 'bucu', version: APP_VERSION, savedAt: new Date().toISOString(),
    params: S.params, stdParams: S.stdParams, pointParams: S.pointParams,
    repWeights: S.repWeights, buVialWeights: S.buVialWeights, groupMeta: S.groupMeta,
    groupTypeOverrides: S.groupTypeOverrides, groupNameOverrides: S.groupNameOverrides,
    groupStdMap: S.groupStdMap, includeGroup: S.includeGroup,
    vierordtFileRole: S.vierordtFileRole, rowEdits: S.rowEdits,
    manualStdRows: S.manualStdRows, manualUksRows: S.manualUksRows,
    customGroups: S.customGroups, sessionAiNameMap: S.sessionAiNameMap,
    files: (S.files || []).map(f => ({ name: f.name, kind: f.kind, rows: f.rows, parsed: f.parsed, map: f.map, meta: f.meta }))
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  a.download = `Sesi_BU_CU_${(S.params?.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.json`;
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
    if (obj.groupTypeOverrides) S.groupTypeOverrides = obj.groupTypeOverrides;
    if (obj.groupNameOverrides) S.groupNameOverrides = obj.groupNameOverrides;
    if (obj.groupStdMap) S.groupStdMap = obj.groupStdMap;
    if (obj.includeGroup) S.includeGroup = obj.includeGroup;
    if (obj.vierordtFileRole) S.vierordtFileRole = obj.vierordtFileRole;
    if (obj.rowEdits) S.rowEdits = obj.rowEdits;
    if (obj.manualStdRows) S.manualStdRows = obj.manualStdRows;
    if (obj.manualUksRows) S.manualUksRows = obj.manualUksRows;
    if (obj.customGroups) S.customGroups = obj.customGroups;
    if (obj.sessionAiNameMap) S.sessionAiNameMap = obj.sessionAiNameMap;
    if (Array.isArray(obj.files)) S.files = obj.files;
    rebuild();
  } catch (err) {
    await askNotice(`File sesi tidak valid: ${err?.message || String(err)}`);
  }
}

async function refreshBackendStatus(quiet = false) {
  const targetUrl = S.backendUrl || DEFAULT_BACKEND_URL;
  if (!targetUrl) return null;
  S._backendChecking = true;
  try {
    const st = await callBridgeWithFallback('test_conn', {}, { label: 'Backend Bridge', accessToken: S.backendToken || '', preferredUrl: targetUrl });
    S.backendStatus = st;
    return st;
  } catch (e) {
    if (!quiet) throw e;
    S.backendStatus = { error: errMsg(e) };
    return null;
  } finally {
    S._backendChecking = false;
    if (S.backendUrl === targetUrl) {
      S._backendCheckedFor = targetUrl;
      renderConnStatus();
      if (S.step === 5) renderSend();
    }
  }
}
