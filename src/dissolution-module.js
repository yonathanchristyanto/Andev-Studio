// ==================== FASE 1: DISOLUSI STUDIO (USP <711> / FI VI) ====================
const DISS_METHOD_DB_TAB = 'Master Metode Disolusi';
const DISS_UDT_DB_TAB = 'Master Metode UDT';
const DISS_ASSAY_DB_TAB = 'Master Metode Assay';
const DISS_METHOD_HEADERS = [
  'Nama Produk', 'Zat Aktif (Nama Standar)', 'Tipe Pelepasan (IR/DR/ER)', 'Apparatus USP', 'RPM',
  'Klaim Label L (mg)', 'Volume Media Utama (mL)', 'Volume Sampling Vs (mL)', 'Mode Koreksi Volume',
  'FP Sampel', 'Kriteria Q (%)', 'Waktu Sampling (menit)',
  'DR Method (A/B)', 'DR Acid Vol (mL)', 'DR Acid Max (%)', 'DR Buffer Vol (mL)', 'DR Buffer Time (mnt)', 'DR Buffer Q (%)',
  'ER Specs JSON', 'Instrumen', 'Referensi Metode', 'Basis Potensi',
  'Koreksi BM (BM1/BM2)', 'BM1 (Zat Aktif)', 'BM2 (Standar Garam/Hidrat)',
  'Ds (Pengenceran Std)', 'RSD Max (%)', 'Aturan SST JSON', 'Konfigurasi Lanjutan JSON',
  'Diperbarui Oleh', 'Waktu Update'
];

const CROSS_DB_CACHE = { status: 'idle', udt: [], assay: [], error: '' };

function createDefaultErSpecs() {
  return [
    { time: '60', label: '1 jam', min: '20', max: '40' },
    { time: '240', label: '4 jam', min: '50', max: '75' },
    { time: '480', label: '8 jam', min: '80', max: '' }
  ];
}

function createDefaultDissConfig() {
  return {
    releaseType: 'IR',        // 'IR' | 'DR_A' | 'DR_B' | 'ER'
    apparatus: 'II (Dayung)', // 'I (Keranjang)' | 'II (Dayung)' | 'III' | 'IV'
    rpm: '50',
    volMedia: '900',
    volSampling: '10',
    replaceMode: 'replace',   // 'replace' | 'no_replace' | 'none'
    fpSample: '1',
    qLimit: '80',
    samplingTimes: '45',
    evalTime: '',
    drAcidVol: '750',
    drAcidTime: '120',
    drAcidMax: '10',
    drBufferVol: '1000',
    drBufferTime: '45',
    drBufferQ: '75',
    erSpecs: createDefaultErSpecs(),
    stageOverride: 'auto'     // 'auto' | 'S1' | 'S2' | 'S3'
  };
}

function ensureDissCfg(p) {
  const src = p || S.params;
  if (!src.diss || typeof src.diss !== 'object') src.diss = createDefaultDissConfig();
  const def = createDefaultDissConfig();
  for (const k of Object.keys(def)) {
    if (src.diss[k] === undefined) src.diss[k] = def[k];
  }
  if (!Array.isArray(src.diss.erSpecs) || !src.diss.erSpecs.length) {
    src.diss.erSpecs = createDefaultErSpecs();
  }
  return src.diss;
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
    fpSample: partial.fpSample || '',
    labelClaim: partial.labelClaim || '',
    qLimit: partial.qLimit || '80',
    drAcidMax: partial.drAcidMax || '10',
    drBufferQ: partial.drBufferQ || '75',
    erSpecs: Array.isArray(partial.erSpecs) ? partial.erSpecs.map(x => ({ ...x })) : null,
    specMin: partial.specMin || '80.0',
    specMax: partial.specMax || '120.0',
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
    quantMode: 'external_std', // 'external_std' | 'calib_linear' | 'vierordt'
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
    specMin: '80.0',
    specMax: '120.0',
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
    diss: createDefaultDissConfig()
  };
}

function parseDissTimeToken(str) {
  const s = String(str || '');
  // Hours first (e.g. "1 jam", "4 hr", "8h", "2.5 jam")
  const hrM = s.match(/(?:^|[\s_\-(])(\d+(?:[.,]\d+)?)\s*(?:jam|hrs?|hours?)(?=$|[\s_\-).,])/i)
    || s.match(/(?:^|[\s_\-(])(\d+(?:[.,]\d+)?)h(?=$|[\s_\-).,])/i);
  if (hrM) {
    const hVal = parseFloat(hrM[1].replace(',', '.'));
    if (isFinite(hVal) && hVal > 0 && hVal <= 72) {
      const mins = Math.round(hVal * 60 * 100) / 100;
      return { timeMin: mins, timeLabel: `${fmtSmartNum(hVal)} jam (${fmtSmartNum(mins)} mnt)`, rawMatch: hrM[0] };
    }
  }
  // Minutes (e.g. "15 min", "30 mnt", "45 menit", "T=15", "T15", "t30m", "Acid 120")
  const minM = s.match(/(?:^|[\s_\-(])(\d+(?:[.,]\d+)?)\s*(?:menit|mnt|min(?:ute)?s?)(?=$|[\s_\-).,])/i)
    || s.match(/(?:^|[\s_\-(])(?:T|TP)\s*=?\s*(\d+(?:[.,]\d+)?)\s*(?:m(?:in|nt)?)?(?=$|[\s_\-).,])/i);
  if (minM) {
    const mVal = parseFloat(minM[1].replace(',', '.'));
    if (isFinite(mVal) && mVal > 0) {
      // Distinguish "T1..T4" tablet ID from timepoints unless unit explicit or V/Vessel present
      const isShortT = /^[\s_\-(]*T\s*([1-4])$/i.test(minM[0].trim()) && !/\b(?:v\d+|vessel|bejana)\b/i.test(s);
      if (!isShortT) {
        return { timeMin: mVal, timeLabel: `${fmtSmartNum(mVal)} mnt`, rawMatch: minM[0] };
      }
    }
  }
  return { timeMin: NaN, timeLabel: '', rawMatch: '' };
}

function detectDissSamplingZones(rawStr) {
  const s = String(rawStr || '').replace(/\.[^.]+$/, '').replace(/[_.-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  const found = [];
  const seen = new Set();
  const push = label => { if (!seen.has(label)) { seen.add(label); found.push(label); } };
  const patterns = [
    [/\b(?:awal|start|init(?:ial)?|beginning)(?:\d{1,2})?\b/i, 'Awal'],
    [/\b(?:atas|top|upper)(?:\d{1,2})?\b/i, 'Atas'],
    [/\b(?:tengah|mid(?:dle)?|center)(?:\d{1,2})?\b/i, 'Tengah'],
    [/\b(?:bawah|bot(?:tom)?|lower)(?:\d{1,2})?\b/i, 'Bawah'],
    [/\b(?:akhir|final|end)(?:\d{1,2})?\b/i, 'Akhir'],
    [/\b(?:kiri|left)(?:\d{1,2})?\b/i, 'Kiri'],
    [/\b(?:kanan|right)(?:\d{1,2})?\b/i, 'Kanan'],
    [/\b(?:depan|front)(?:\d{1,2})?\b/i, 'Depan'],
    [/\b(?:belakang|back)(?:\d{1,2})?\b/i, 'Belakang'],
    [/\b(?:komposit|composite)(?:\d{1,2})?\b/i, 'Komposit']
  ];
  patterns.forEach(([re, label]) => {
    if (re.test(s)) push(label);
  });
  return found;
}

function classifyAssayRow(rawName, fileName = '', contextHint = null) {
  const n = String(rawName || '').replace(/\s+/g, ' ').trim();
  const low = n.toLowerCase();
  const fnNorm = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_.-]+/g, ' ');
  const fLow = fnNorm.toLowerCase();

  // 1. User session overrides first
  const ov = S.sessionAiNameMap[`${fileName}::${rawName}`] || S.sessionAiNameMap[rawName];
  if (ov) {
    if (ov.type === 'ignore') return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'uks') return { kind: 'uks', setName: ov.setName || 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'std') return { kind: 'std', stdName: ov.stdName || 'Standar', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'bsMid' || ov.type === 'bsEnd') return { kind: ov.type, stdName: ov.stdName || '', groupName: '', pointName: '', repNo: 1, repLabel: '' };
    if (ov.type === 'sample') {
      return {
        kind: 'sample',
        groupName: ov.groupName || 'Disolusi',
        pointName: ov.pointName || 'Utama',
        repNo: ov.repNo || 1,
        repLabel: ov.repLabel || `V${ov.repNo || 1}`,
        timeMin: isFinite(Number(ov.timeMin)) ? Number(ov.timeMin) : NaN,
        phase: ov.phase || 'main',
        stage: ov.stage || '',
        samplingZone: ov.samplingZone || ''
      };
    }
  }

  const pfx = normAssayPrefix(n);
  if (pfx && S.prefixAliases[pfx] && !contextHint) {
    const al = S.prefixAliases[pfx];
    return {
      kind: 'sample',
      groupName: al.groupName || 'Disolusi',
      pointName: al.pointName || 'Utama',
      repNo: parseInt(al.repNo, 10) || 1,
      repLabel: `V${parseInt(al.repNo, 10) || 1}`,
      samplingZone: al.samplingZone || ''
    };
  }

  const isBlankFile = /\b(?:blank|blko|blk)\b/i.test(fLow);
  if (/\b(?:blank|blko|blk|pelarut|mobile\s*phase|solv(?:ent)?|wash|equilib|media\s*kosong)\b/i.test(low) || (!n && isBlankFile)) {
    return { kind: 'ignore', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  if (/\b(?:uks|sst|system\s*suit|suitability|kesesuaian|sensitivity|loq)\b/i.test(low)) {
    return { kind: 'uks', setName: /\bsst\b|suitability/i.test(low) ? 'SST' : 'UKS', groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  const rowHasSamplePrefix = /^(?:samp(?:el|le)|disolusi|diso|vessel|bejana|core|coat|acid|buffer)\b/i.test(low);
  const inferStdPhase = () => {
    if (/\b(?:acid|asam|hcl|0[.,]1\s*n)\b/i.test(low) || /\b(?:acid|asam|hcl)\b/i.test(fLow)) return { stdPhase: 'acid', phaseLabel: 'Acid' };
    if (/\b(?:buffer|dapar|basa|fosfat|phosphate)\b/i.test(low) || /\b(?:buffer|dapar|basa)\b/i.test(fLow)) return { stdPhase: 'buffer', phaseLabel: 'Buffer' };
    return { stdPhase: 'main', phaseLabel: '' };
  };
  if (/\b(?:(?:bs|bracketing|std|standar|standard|check\s*std)\s*[-_]?\s*(?:mid|tengah)|mid\s*std)\b/i.test(low)) {
    const { stdPhase } = inferStdPhase();
    return { kind: 'bsMid', stdName: '', stdPhase, groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }
  if (/\b(?:(?:bs|bracketing|std|standar|standard)\s*[-_]?\s*(?:end|akhir)|check\s*std|std\s*check|end\s*std)\b/i.test(low)
    || (!rowHasSamplePrefix && /\bbs\b/i.test(low))) {
    const { stdPhase } = inferStdPhase();
    return { kind: 'bsEnd', stdName: '', stdPhase, groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  const isStdRow = /\b(?:std|standard|standar|baku|cal|kalibrasi|kurva|level|lvl|stock)\b/i.test(low)
    || /\b(?:ws|rs)\b/i.test(low)
    || (/\b(?:std|standar|standard|cal|kurva)\b/i.test(fLow) && !/\b(?:samp(?:el|le)|vessel|bejana|udt|v\d+|awal|tengah|akhir|atas|bawah|disolusi|diso)(?:\d{1,2})?\b/i.test(low));
  if (isStdRow && !/\b(?:samp(?:el|le)|vessel|bejana)\b/i.test(low)) {
    const compTag = contextHint?.compound || '';
    const { stdPhase, phaseLabel } = inferStdPhase();
    const baseLabel = phaseLabel ? `Standar ${phaseLabel}` : 'Standar Disolusi';
    const stdNm = compTag ? `${baseLabel} (${compTag})` : baseLabel;
    return { kind: 'std', stdName: stdNm, stdPhase, groupName: '', pointName: '', repNo: 1, repLabel: '' };
  }

  // Dissolution Sample Classification (Stage, Phase, Timepoint, Vessel No, Group/Zone)
  const stageM = n.match(/\b(S[123]|A[123]|B[123]|L[123])\b/i);
  const stage = stageM ? stageM[1].toUpperCase() : '';

  let phase = 'main';
  if (/^A[123]$/.test(stage) || /\b(?:acid|asam|hcl|0[.,]1\s*n)\b/i.test(n) || /\b(?:acid|asam|hcl)\b/i.test(fLow)) {
    phase = 'acid';
  } else if (/^B[123]$/.test(stage) || /\b(?:buffer|dapar|basa|fosfat|phosphate|ph\s*[5-8])\b/i.test(n) || /\b(?:buffer|dapar|basa)\b/i.test(fLow)) {
    phase = 'buffer';
  }

  // Parse Timepoint
  let tInfo = parseDissTimeToken(n);
  if (!isFinite(tInfo.timeMin)) {
    tInfo = parseDissTimeToken(fileName);
  }

  // Parse Vessel Number (1..24)
  let repNo = 0;
  const vM = n.match(/\b(?:vessel|bejana|becker|tab(?:let)?|kap(?:let|sul)?|v)\s*[-_#]?\s*(\d{1,2})\b/i);
  if (vM) {
    const cand = parseInt(vM[1], 10);
    if (cand >= 1 && cand <= 24) repNo = cand;
  }
  if (!repNo) {
    const parenM = n.match(/\((\d{1,2})\)/);
    if (parenM) {
      const cand = parseInt(parenM[1], 10);
      if (cand >= 1 && cand <= 24) repNo = cand;
    }
  }
  if (!repNo) {
    // Strip matched time token first so "T15" doesn't feed vessel parser
    const cleanedForNum = tInfo.rawMatch ? n.replace(tInfo.rawMatch, ' ') : n;
    const attZoneM = cleanedForNum.match(/\b(?:awal|tengah|akhir|atas|bawah|kiri|kanan|depan|belakang|komposit|composite|top|upper|bot(?:tom)?|lower|mid(?:dle)?|start|final|end)(\d{1,2})\s*$/i);
    if (attZoneM) {
      const cand = parseInt(attZoneM[1], 10);
      if (cand >= 1 && cand <= 24) repNo = cand;
    }
    if (!repNo) {
      const trailM = cleanedForNum.match(/(?:^|[\s_\-#])(\d{1,2})(?:\s*(?:rep\d*|r\d*))?$/i);
      if (trailM) {
        const before = cleanedForNum.slice(0, trailM.index).trim();
        const cand = parseInt(trailM[1], 10);
        if (cand >= 1 && cand <= 24 && !/\b(?:ph|hcl|stage|tahap|batch|lot)$/i.test(before)) repNo = cand;
      }
    }
  }
  if (!repNo) repNo = 1;

  // Sampling Zone & Group / Formulation Zone
  const rowZones = detectDissSamplingZones(n);
  const fnZones = detectDissSamplingZones(fnNorm);
  const zone = rowZones.length ? rowZones[0] : (fnZones.length === 1 ? fnZones[0] : '');

  const rowHasCore = /\b(?:core|inti)\b/i.test(n);
  const rowHasCoat = /\b(?:coat(?:ed|ing)?|salut)\b/i.test(n);
  const fnHasCore = /\b(?:core|inti)\b/i.test(fnNorm);
  const fnHasCoat = /\b(?:coat(?:ed|ing)?|salut)\b/i.test(fnNorm);
  const fnOnlyCore = fnHasCore && !fnHasCoat;
  const fnOnlyCoat = fnHasCoat && !fnHasCore;

  let groupName = 'Disolusi';
  if ((rowHasCore && !rowHasCoat) || (!rowHasCore && !rowHasCoat && fnOnlyCore)) {
    groupName = zone ? `Core ${zone}` : 'Sampel Core';
  } else if ((rowHasCoat && !rowHasCore) || (!rowHasCore && !rowHasCoat && fnOnlyCoat)) {
    groupName = zone ? `Coat ${zone}` : 'Sampel Coat';
  } else if (/\b(?:ref(?:erence)?|komparator|inovator|pembanding)\b/i.test(n)) {
    groupName = zone ? `Reference — ${zone}` : 'Reference';
  } else if (/\b(?:test|uji|trial|formula\s*[a-z0-9]+)\b/i.test(n)) {
    const fm = n.match(/\b(formula\s*[a-z0-9]+|trial\s*[a-z0-9]+|test)\b/i);
    const base = fm ? fm[1].replace(/\s+/g, ' ').trim() : 'Test';
    groupName = zone ? `${base} — ${zone}` : base;
  } else {
    const bNo = extractBatchFromString(n) || extractBatchFromString(fileName);
    if (bNo) groupName = zone ? `Batch ${bNo} — ${zone}` : `Batch ${bNo}`;
    else if (phase === 'acid') groupName = zone ? `Acid Stage — ${zone}` : 'Acid Stage';
    else if (phase === 'buffer') groupName = zone ? `Buffer Stage — ${zone}` : 'Buffer Stage';
    else if (zone) groupName = `Disolusi — ${zone}`;
  }

  let pointName = 'Utama';
  if (isFinite(tInfo.timeMin)) {
    pointName = phase === 'acid'
      ? `Acid ${tInfo.timeLabel}`
      : (phase === 'buffer' ? `Buffer ${tInfo.timeLabel}` : tInfo.timeLabel);
  } else if (phase === 'acid') {
    pointName = 'Acid Stage';
  } else if (phase === 'buffer') {
    pointName = 'Buffer Stage';
  } else if (stage) {
    pointName = `Stage ${stage}`;
  }

  return {
    kind: 'sample',
    groupName,
    pointName,
    timeMin: tInfo.timeMin,
    phase,
    stage,
    samplingZone: zone,
    repNo,
    repLabel: `Vessel ${repNo}`
  };
}

function buildAssayModel() {
  const activeFiles = (S.files || []).filter(f => f && !isFileIgnored(f.name));
  const rawRows = [];
  const rowCountsByKey = {};

  activeFiles.forEach(f => {
    const rows = fileRows(f);
    rows.forEach((r, idx) => {
      const rowKey = `${f.name}::${idx}`;
      const ed = (S.rowEdits && S.rowEdits[rowKey]) || {};
      if (ed._deleted) return;
      const merged = {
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
      };
      rowCountsByKey[normInjBaseName(merged.name)] = (rowCountsByKey[normInjBaseName(merged.name)] || 0) + 1;
      rawRows.push(merged);
    });
  });

  // Include manual Vierordt 2λ rows if entered
  const p = S.params || (S.params = createBlankParams());
  if (p.quantMode === 'vierordt' && Array.isArray(p.vierordt?.manualSamples)) {
    p.vierordt.manualSamples.forEach((ms, mi) => {
      const rk = `vierordt_manual_${mi}`;
      const ed = (S.rowEdits && S.rowEdits[rk]) || {};
      rawRows.push({
        rowKey: rk,
        file: 'Manual 2λ',
        name: ed.name !== undefined ? ed.name : (ms.name || `Vessel ${mi + 1}`),
        compound: '',
        area: ed.area !== undefined ? toNum(ed.area) : toNum(ms.a1),
        area2: ed.area2 !== undefined ? toNum(ed.area2) : toNum(ms.a2),
        rt: NaN, tail: NaN, res: NaN, pv: NaN, plates: NaN,
        vRole: 'both'
      });
    });
  }

  // Auto-fill metadata only when empty
  ensureDissCfg(p);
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

  // Vierordt L1/L2 file pairing if separate L1 and L2 files uploaded
  const hasL1 = rawRows.some(r => r.vRole === 'l1');
  const hasL2 = rawRows.some(r => r.vRole === 'l2');
  let workingRows = rawRows;
  if (p.quantMode === 'vierordt' && (hasL1 || hasL2)) {
    const byInj = new Map();
    rawRows.forEach(r => {
      if (r.vRole === 'both') {
        byInj.set(`both::${r.rowKey}`, r);
        return;
      }
      const key = normInjBaseName(r.name);
      if (!byInj.has(key)) byInj.set(key, { ...r });
      const cur = byInj.get(key);
      if (r.vRole === 'l1') cur.area = r.area;
      else if (r.vRole === 'l2') cur.area2 = r.area;
    });
    workingRows = [...byInj.values()];
  }

  // Compound detection for FDC / IS / Sum Peaks
  const cmpNames = [...new Set(workingRows.map(r => String(r.compound || '').trim()).filter(Boolean))];
  const detectedCompounds = cmpNames;
  const multiCompound = cmpNames.length >= 2;
  let isCompoundName = '';
  let nonIsCompounds = [...cmpNames];
  if (multiCompound) {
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

  // Helper to assemble UKS, Std, Groups from a list of rows
  function dissGroupSortKey(g) {
    const nm = String(g.name || '').trim();
    const low = nm.toLowerCase();
    let catRank = 4;
    if (/^acid\s*stage/.test(low)) catRank = 0;
    else if (/^buffer\s*stage/.test(low)) catRank = 1;
    else if (/^(?:sampel\s+)?core\b/.test(low)) catRank = 2;
    else if (/^(?:sampel\s+)?coat\b/.test(low)) catRank = 3;
    const zoneOrder = { '': 0, awal: 1, atas: 2, tengah: 3, bawah: 4, akhir: 5, kiri: 6, kanan: 7, depan: 8, belakang: 9, komposit: 10 };
    let zone = String(g.samplingZone || '').toLowerCase();
    let base = nm.replace(/\s+[—–-]\s+(?:awal|atas|tengah|bawah|akhir|kiri|kanan|depan|belakang|komposit)\s*$/i, '').trim();
    const spZoneM = base.match(/^(core|coat)\s+(awal|atas|tengah|bawah|akhir|kiri|kanan|depan|belakang|komposit)$/i);
    if (spZoneM) {
      base = spZoneM[1];
      if (!zone) zone = spZoneM[2].toLowerCase();
    }
    const zRank = Object.prototype.hasOwnProperty.call(zoneOrder, zone) ? zoneOrder[zone] : 99;
    return { catRank, base: base.toLowerCase(), zRank, nm };
  }

  function assemblePartition(rowsList, stdFallbackLabel = 'Standar Disolusi', contextHint = null) {
    const uksMap = new Map();
    const rawStdByKey = new Map();
    const groupMap = new Map();
    const unassigned = [];

    // Inject manual UKS rows
    (S.manualUksRows || []).forEach((mr, mi) => {
      if (!uksMap.has('UKS')) uksMap.set('UKS', { id: 'uks_UKS', name: 'UKS', file: 'Manual', sourceFiles: [], rows: [] });
      uksMap.get('UKS').rows.push({ ...mr, rowKey: mr.rowKey || `manual_uks_${mi}`, name: mr.name || `UKS Manual ${mi + 1}` });
    });

    // Inject manual Std rows
    if (Array.isArray(S.manualStdRows) && S.manualStdRows.length) {
      rawStdByKey.set('Manual::main', {
        file: 'Manual',
        stdName: stdFallbackLabel,
        stdPhase: 'main',
        sourceFiles: ['Manual'],
        stdRows: [...S.manualStdRows],
        bsMidRows: [],
        bsEndRows: []
      });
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
        const ph = cls.stdPhase || 'main';
        const fKey = r.file || 'default';
        const sKey = `${fKey}::${ph}`;
        if (!rawStdByKey.has(sKey)) {
          rawStdByKey.set(sKey, {
            file: fKey,
            stdName: cls.stdName || (ph === 'acid' ? 'Standar Acid' : (ph === 'buffer' ? 'Standar Buffer' : stdFallbackLabel)),
            stdPhase: ph,
            sourceFiles: r.file ? [r.file] : [],
            stdRows: [],
            bsMidRows: [],
            bsEndRows: []
          });
        }
        const st = rawStdByKey.get(sKey);
        if (r.file && !st.sourceFiles.includes(r.file)) st.sourceFiles.push(r.file);
        if (cls.kind === 'bsMid') st.bsMidRows.push(r);
        else if (cls.kind === 'bsEnd') st.bsEndRows.push(r);
        else st.stdRows.push(r);
        return;
      }
      if (cls.kind === 'sample') {
        const gKey = cls.groupName || 'Disolusi';
        if (!groupMap.has(gKey)) {
          const gid = `grp_${gKey.replace(/[^A-Za-z0-9]+/g, '_')}`;
          groupMap.set(gKey, { id: gid, name: gKey, origName: gKey, samplingZone: cls.samplingZone || '', stdId: '', pointsMap: new Map(), file: r.file, sourceFiles: [] });
        }
        const g = groupMap.get(gKey);
        if (!g.samplingZone && cls.samplingZone) g.samplingZone = cls.samplingZone;
        if (r.file && !g.sourceFiles.includes(r.file)) g.sourceFiles.push(r.file);
        const ptKey = cls.pointName || 'Utama';
        if (!g.pointsMap.has(ptKey)) {
          g.pointsMap.set(ptKey, {
            id: `${g.id}::${ptKey}`,
            name: ptKey,
            timeMin: cls.timeMin,
            phase: cls.phase || 'main',
            stage: cls.stage || '',
            reps: []
          });
        }
        const pt = g.pointsMap.get(ptKey);
        if (!isFinite(pt.timeMin) && isFinite(cls.timeMin)) pt.timeMin = cls.timeMin;
        pt.reps.push({
          ...r,
          repNo: cls.repNo || 1,
          repLabel: cls.repLabel || `Vessel ${cls.repNo || 1}`,
          stage: cls.stage || ''
        });
        return;
      }
      unassigned.push(r);
    });

    // Multi-file standard separation per (file, stdPhase)
    const anchorsByPhase = new Map();
    const orphanStds = [];
    for (const fg of rawStdByKey.values()) {
      if (fg.stdRows.length > 0) {
        if (!anchorsByPhase.has(fg.stdPhase)) anchorsByPhase.set(fg.stdPhase, []);
        anchorsByPhase.get(fg.stdPhase).push(fg);
      } else {
        orphanStds.push(fg);
      }
    }
    const finalAnchors = [];
    const multiCountByPhase = new Map();
    for (const [ph, arr] of anchorsByPhase.entries()) {
      if (arr.length > 1 && arr.every(a => a.stdRows.length <= 2)) {
        const base = arr[0];
        for (let k = 1; k < arr.length; k++) {
          const ex = arr[k];
          base.stdRows.push(...ex.stdRows);
          base.bsMidRows.push(...ex.bsMidRows);
          base.bsEndRows.push(...ex.bsEndRows);
          (ex.sourceFiles || []).forEach(fn => { if (fn && !base.sourceFiles.includes(fn)) base.sourceFiles.push(fn); });
        }
        multiCountByPhase.set(ph, 1);
        finalAnchors.push(base);
      } else {
        multiCountByPhase.set(ph, arr.length);
        finalAnchors.push(...arr);
      }
    }
    if (!finalAnchors.length && orphanStds.length) {
      finalAnchors.push(orphanStds.shift());
    }
    orphanStds.forEach(orp => {
      const target = finalAnchors.find(a => a.file === orp.file && a.stdPhase === orp.stdPhase)
        || finalAnchors.find(a => a.stdPhase === orp.stdPhase)
        || finalAnchors[0];
      if (target) {
        target.bsMidRows.push(...orp.bsMidRows);
        target.bsEndRows.push(...orp.bsEndRows);
        (orp.sourceFiles || []).forEach(fn => { if (fn && !target.sourceFiles.includes(fn)) target.sourceFiles.push(fn); });
      }
    });
    const stdSets = finalAnchors.map((a, idx) => {
      const compSlug = contextHint?.compound ? `${String(contextHint.compound).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 18)}_` : '';
      const phaseArrLen = multiCountByPhase.get(a.stdPhase) || 1;
      const baseName = a.stdName || (a.stdPhase === 'acid' ? 'Standar Acid' : (a.stdPhase === 'buffer' ? 'Standar Buffer' : stdFallbackLabel));
      const dispName = phaseArrLen > 1 ? `${baseName} (${a.file})` : baseName;
      const stdId = phaseArrLen > 1
        ? `std_${compSlug}${(a.stdPhase || 'main')}_${idx + 1}_${String(a.file || idx).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 24)}`
        : `std_${baseName.replace(/[^A-Za-z0-9]+/g, '_')}`;
      const omitMid = Boolean(S.omittedBracketing && S.omittedBracketing[`${stdId}|mid`]);
      const omitEnd = Boolean(S.omittedBracketing && S.omittedBracketing[`${stdId}|end`]);
      return {
        id: stdId,
        name: dispName,
        stdPhase: a.stdPhase || 'main',
        file: a.sourceFiles.length ? a.sourceFiles.join(' + ') : a.file,
        sourceFiles: [...a.sourceFiles],
        stdRows: a.stdRows,
        bsMidRows: omitMid ? [] : a.bsMidRows,
        bsEndRows: omitEnd ? [] : a.bsEndRows
      };
    });

    // Ensure customGroups (manual dissolution structure) are materialized cleanly
    (S.customGroups || []).forEach(cg => {
      const gKey = cg.name || 'Disolusi';
      if (!groupMap.has(gKey)) {
        groupMap.set(gKey, { id: cg.id || `grp_${gKey}`, name: gKey, origName: gKey, samplingZone: '', stdId: '', pointsMap: new Map(), file: 'Manual', sourceFiles: [] });
      }
      const g = groupMap.get(gKey);
      (cg.points || []).forEach(cp => {
        const ptKey = cp.name || 'Utama';
        if (!g.pointsMap.has(ptKey)) {
          const parsedT = parseDissTimeToken(ptKey);
          g.pointsMap.set(ptKey, {
            id: `${g.id}::${ptKey}`,
            name: ptKey,
            timeMin: isFinite(Number(cp.timeMin)) ? Number(cp.timeMin) : parsedT.timeMin,
            phase: cp.phase || (/acid|asam/i.test(ptKey) ? 'acid' : (/buffer|dapar/i.test(ptKey) ? 'buffer' : 'main')),
            stage: cp.stage || '',
            reps: []
          });
        }
        const pt = g.pointsMap.get(ptKey);
        const nV = Math.max(1, Number(cp.nReps) || 6);
        if (!pt.reps.length) {
          for (let vi = 1; vi <= nV; vi++) {
            const rk = `manual::${g.id}::${ptKey}::V${vi}`;
            const ed = (S.rowEdits && S.rowEdits[rk]) || {};
            pt.reps.push({
              rowKey: rk,
              name: `${ptKey} V${vi}`,
              file: 'Manual',
              area: ed.area !== undefined ? toNum(ed.area) : NaN,
              area2: ed.area2 !== undefined ? toNum(ed.area2) : NaN,
              rt: ed.rt !== undefined ? toNum(ed.rt) : NaN,
              tail: ed.tail !== undefined ? toNum(ed.tail) : NaN,
              plates: ed.plates !== undefined ? toNum(ed.plates) : NaN,
              repNo: vi,
              repLabel: `Vessel ${vi}`
            });
          }
        }
      });
    });

    const firstStdId = stdSets[0] ? stdSets[0].id : '';
    const groups = [...groupMap.values()].map(g => {
      const ovName = (S.groupNameOverrides && S.groupNameOverrides[g.id]) ? S.groupNameOverrides[g.id] : g.name;
      const points = [...g.pointsMap.values()].sort((a, b) => {
        const pOrder = ph => ph === 'acid' ? 0 : (ph === 'buffer' ? 2 : 1);
        const po = pOrder(a.phase) - pOrder(b.phase);
        if (po !== 0) return po;
        if (isFinite(a.timeMin) && isFinite(b.timeMin) && a.timeMin !== b.timeMin) return a.timeMin - b.timeMin;
        return String(a.name).localeCompare(String(b.name));
      });
      points.forEach(pt => {
        pt.reps.sort((a, b) => (a.repNo || 0) - (b.repNo || 0));
      });
      const gPhases = [...new Set(points.map(pt => pt.phase || 'main'))];
      const primaryPhase = gPhases.length === 1 ? gPhases[0] : '';
      let chosenStd = firstStdId;
      if (S.groupStdMap && S.groupStdMap[g.id] && stdSets.find(s => s.id === S.groupStdMap[g.id])) {
        chosenStd = S.groupStdMap[g.id];
      } else if (stdSets.length > 1) {
        const sameFileAndPhase = stdSets.find(s => (s.sourceFiles || []).some(fn => (g.sourceFiles || []).includes(fn)) && (!primaryPhase || s.stdPhase === primaryPhase));
        const samePhase = primaryPhase ? stdSets.find(s => s.stdPhase === primaryPhase) : null;
        const sameFile = stdSets.find(s => (s.sourceFiles || []).some(fn => (g.sourceFiles || []).includes(fn)));
        chosenStd = (sameFileAndPhase || samePhase || sameFile || stdSets[0]).id;
      }
      return { id: g.id, name: ovName, origName: g.origName, samplingZone: g.samplingZone || '', file: g.file, sourceFiles: g.sourceFiles || [], stdId: chosenStd, points };
    }).sort((a, b) => {
      const ka = dissGroupSortKey(a), kb = dissGroupSortKey(b);
      if (ka.catRank !== kb.catRank) return ka.catRank - kb.catRank;
      const bc = ka.base.localeCompare(kb.base);
      if (bc !== 0) return bc;
      if (ka.zRank !== kb.zRank) return ka.zRank - kb.zRank;
      return ka.nm.localeCompare(kb.nm);
    });

    return { uksSets: [...uksMap.values()], stdSets, groups, unassigned };
  }

  // Handle Internal Standard pairing or Sum Peaks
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
        ...sl.main,
        isArea: isA,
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
      const breakdown = arr.map(x => ({
        compound: x.compound || x.name,
        area: toNum(x.area),
        pctShare: totalA > 0 ? (toNum(x.area) / totalA) * 100 : NaN
      }));
      modelRows.push({ ...base, area: totalA, peakBreakdown: breakdown });
    }
  }

  let mainPart = assemblePartition(modelRows);
  let analyteModels = [];

  if (isFdc) {
    const activeCmps = nonIsCompounds.length >= 2 ? nonIsCompounds : (p.analytes.length >= 2 ? p.analytes.map(a => a.name) : ['Zat Aktif 1', 'Zat Aktif 2']);
    if (!Array.isArray(p.analytes) || p.analytes.length < activeCmps.length) {
      p.analytes = activeCmps.map((cn, idx) => createDefaultAnalyteProfile({
        ...(p.analytes[idx] || {}),
        name: cn,
        stdName: (p.analytes[idx] && p.analytes[idx].stdName) || cn
      }));
    }
    analyteModels = p.analytes.map((prof, idx) => {
      const rowsForA = workingRows.filter(r => {
        if (!r.compound) return idx === 0;
        return r.compound.toLowerCase() === String(prof.name || '').toLowerCase();
      });
      const part = assemblePartition(rowsForA.length ? rowsForA : workingRows, `Standar ${prof.name}`, { compound: prof.name });
      return { profile: prof, ...part };
    });
    if (analyteModels[0]) mainPart = { ...analyteModels[0] };
  }

  // Calibration curve suggestion heuristic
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
    uksSets: mainPart.uksSets,
    stdSets: mainPart.stdSets,
    groups: mainPart.groups,
    unassigned: mainPart.unassigned,
    isFdc,
    analyteModels,
    detectedCompounds,
    effectivePeakMode,
    isActive,
    sumActive,
    isCompoundName,
    calibSuggestion,
    conflicts: []
  };
}

function getEffectiveDissPointParams(pt, profile, p) {
  const diss = ensureDissCfg(p);
  const pp = getPointParamObj(pt.id);
  const relType = diss.releaseType || 'IR';
  const phase = pt.phase || 'main';
  let defaultVm = toNum(diss.volMedia) || 900;
  if (relType === 'DR_A') {
    defaultVm = phase === 'acid' ? (toNum(diss.drAcidVol) || 750) : (toNum(diss.drBufferVol) || 1000);
  } else if (relType === 'DR_B') {
    defaultVm = phase === 'acid' ? (toNum(diss.drAcidVol) || 1000) : (toNum(diss.drBufferVol) || 1000);
  }
  const fpParsed = parseDilutionExpr((profile && profile.fpSample) || diss.fpSample || '1');
  const fpVal = fpParsed.valid ? fpParsed.value : 1;
  const computedDu = defaultVm * fpVal;
  const duOvParsed = parseDilutionExpr(pp.du || (profile && profile.du) || '');
  const duEff = duOvParsed.valid ? duOvParsed.value : computedDu;
  const L_raw = (profile && profile.labelClaim) || p.labelClaim || '';
  const L = toNum(L_raw);
  return { vm: defaultVm, fpVal, computedDu, duEff, L, isOverrideDu: duOvParsed.valid };
}

function evaluateIrStage(vals, Q, forcedStage = 'auto') {
  const n = vals.length;
  const avg = mean(vals);
  const mn = n ? Math.min(...vals) : NaN;
  const mx = n ? Math.max(...vals) : NaN;
  const sd = sdev(vals);
  const rsd = rsdPct(vals);
  if (!n || !isFinite(Q)) {
    return { stage: forcedStage === 'auto' ? 'S1' : forcedStage, pass: null, statusText: 'Menunggu Data', nextStep: '', n, avg, min: mn, max: mx, sd, rsd, Q };
  }
  const st = (forcedStage && forcedStage !== 'auto') ? forcedStage : (n <= 6 ? 'S1' : (n <= 12 ? 'S2' : 'S3'));
  if (st === 'S1') {
    const fails = vals.filter(v => v < Q + 5);
    const pass = fails.length === 0 && n >= 6;
    const statusText = fails.length === 0
      ? (n < 6 ? `Sementara Memenuhi S1 (${n}/6 unit ≥ ${fmt(Q + 5, 0)}%)` : `MEMENUHI SYARAT S1 (Semua unit ≥ Q + 5% = ${fmt(Q + 5, 1)}%)`)
      : `TIDAK MEMENUHI S1 (${fails.length} unit < ${fmt(Q + 5, 1)}%)`;
    return { stage: 'S1', pass: fails.length === 0 ? (n >= 6 ? true : null) : false, statusText, nextStep: fails.length ? 'Lanjutkan ke Tahap S2 (tambah 6 unit, total 12 unit)' : '', n, avg, min: mn, max: mx, sd, rsd, Q };
  }
  if (st === 'S2') {
    const avgOk = avg >= Q;
    const lowFails = vals.filter(v => v < Q - 15);
    const pass = avgOk && lowFails.length === 0;
    const statusText = pass
      ? `MEMENUHI SYARAT S2 (Rata-rata ${fmt(avg, 1)}% ≥ Q ${fmt(Q, 0)}%, Min ${fmt(mn, 1)}% ≥ Q-15%)`
      : `TIDAK MEMENUHI S2 (${!avgOk ? `Avg < ${fmt(Q, 1)}%` : `${lowFails.length} unit < ${fmt(Q - 15, 1)}%`})`;
    return { stage: 'S2', pass, statusText, nextStep: pass ? '' : 'Lanjutkan ke Tahap S3 (tambah 12 unit, total 24 unit)', n, avg, min: mn, max: mx, sd, rsd, Q };
  }
  const avgOk = avg >= Q;
  const cntUnder15 = vals.filter(v => v < Q - 15).length;
  const anyUnder25 = vals.some(v => v < Q - 25);
  const pass = avgOk && cntUnder15 <= 2 && !anyUnder25;
  const statusText = pass
    ? `MEMENUHI SYARAT S3 (Rata-rata ${fmt(avg, 1)}% ≥ Q, unit < Q-15%: ${cntUnder15}/2 maks, Min ≥ Q-25%)`
    : `TIDAK MEMENUHI SYARAT S3`;
  return { stage: 'S3', pass, statusText, nextStep: pass ? '' : 'TMS Disolusi Tahap S3', n, avg, min: mn, max: mx, sd, rsd, Q };
}

function evaluateDrAcidStage(vals, maxAcid = 10) {
  const n = vals.length;
  const avg = mean(vals);
  const mn = n ? Math.min(...vals) : NaN;
  const mx = n ? Math.max(...vals) : NaN;
  if (!n || !isFinite(maxAcid)) return { stage: 'A1', pass: null, statusText: 'Menunggu Data Acid', nextStep: '', n, avg, min: mn, max: mx };
  if (n <= 6) {
    const over = vals.filter(v => v > maxAcid);
    const pass = over.length === 0 ? (n >= 6 ? true : null) : false;
    return {
      stage: 'A1', pass,
      statusText: over.length === 0 ? `MEMENUHI ACID A1 (Semua unit ≤ ${fmt(maxAcid, 1)}%)` : `TIDAK MEMENUHI A1 (${over.length} unit > ${fmt(maxAcid, 1)}%)`,
      nextStep: over.length ? 'Lanjut Tahap Acid A2 (tambah 6 unit)' : '', n, avg, min: mn, max: mx
    };
  }
  if (n <= 12) {
    const pass = avg <= maxAcid && mx <= 25;
    return {
      stage: 'A2', pass,
      statusText: pass ? `MEMENUHI ACID A2 (Avg ${fmt(avg, 1)}% ≤ ${fmt(maxAcid, 1)}%, Max ≤ 25%)` : 'TIDAK MEMENUHI ACID A2',
      nextStep: pass ? '' : 'Lanjut Tahap Acid A3 (tambah 12 unit)', n, avg, min: mn, max: mx
    };
  }
  const cntOver10 = vals.filter(v => v > maxAcid).length;
  const pass = avg <= maxAcid && cntOver10 <= 2 && mx <= 25;
  return {
    stage: 'A3', pass,
    statusText: pass ? `MEMENUHI ACID A3` : 'TIDAK MEMENUHI ACID A3',
    nextStep: '', n, avg, min: mn, max: mx
  };
}

function evaluateErStage(tpArr, erSpecs) {
  const specs = (erSpecs || []).filter(sp => isFinite(toNum(sp.time)));
  if (!specs.length || !tpArr.length) return { stage: 'L1', pass: null, statusText: 'Lengkapi rentang ER', details: [] };
  let maxN = 0;
  const matched = [];
  specs.forEach(sp => {
    const tTarget = toNum(sp.time);
    const pt = tpArr.find(x => isFinite(x.timeMin) && Math.abs(x.timeMin - tTarget) < 0.5)
      || tpArr.find(x => String(x.pointName).toLowerCase().includes(String(sp.time).toLowerCase()));
    const vals = pt ? fin(pt.vesselCells.map(c => c.pctDiss)) : [];
    maxN = Math.max(maxN, vals.length);
    const lo = toNum(sp.min);
    const hi = toNum(sp.max);
    matched.push({ sp, pt, vals, lo, hi, avg: mean(vals), min: vals.length ? Math.min(...vals) : NaN, max: vals.length ? Math.max(...vals) : NaN });
  });
  const stage = maxN <= 6 ? 'L1' : (maxN <= 12 ? 'L2' : 'L3');
  let allPass = matched.some(m => m.vals.length > 0) ? true : null;
  matched.forEach(m => {
    if (!m.vals.length) { allPass = allPass === false ? false : null; return; }
    let ok = true;
    if (stage === 'L1') {
      ok = m.vals.every(v => (!isFinite(m.lo) || v >= m.lo) && (!isFinite(m.hi) || v <= m.hi));
    } else if (stage === 'L2') {
      const avgOk = (!isFinite(m.lo) || m.avg >= m.lo) && (!isFinite(m.hi) || m.avg <= m.hi);
      const tolOk = m.vals.every(v => (!isFinite(m.lo) || v >= m.lo - 10) && (!isFinite(m.hi) || v <= m.hi + 10));
      ok = avgOk && tolOk;
    } else {
      const avgOk = (!isFinite(m.lo) || m.avg >= m.lo) && (!isFinite(m.hi) || m.avg <= m.hi);
      const out10 = m.vals.filter(v => (isFinite(m.lo) && v < m.lo - 10) || (isFinite(m.hi) && v > m.hi + 10)).length;
      const out20 = m.vals.some(v => (isFinite(m.lo) && v < m.lo - 20) || (isFinite(m.hi) && v > m.hi + 20));
      ok = avgOk && out10 <= 2 && !out20;
    }
    m.pass = ok;
    if (!ok) allPass = false;
  });
  const statusText = allPass === null ? 'Menunggu Data Waktu ER'
    : (allPass ? `MEMENUHI SYARAT ER ${stage}` : `TIDAK MEMENUHI SYARAT ER ${stage}`);
  return { stage, pass: allPass, statusText, details: matched };
}

function computeSimilarityF2(curveA, curveB) {
  // curveA, curveB: [{ timeMin, avgPct }] sorted by timeMin
  if (!Array.isArray(curveA) || !Array.isArray(curveB)) return null;
  const pairs = [];
  curveA.forEach(a => {
    if (!isFinite(a.timeMin) || !isFinite(a.avgPct)) return;
    const b = curveB.find(x => isFinite(x.timeMin) && Math.abs(x.timeMin - a.timeMin) < 0.1 && isFinite(x.avgPct));
    if (b) pairs.push({ t: a.timeMin, R: a.avgPct, T: b.avgPct });
  });
  if (pairs.length < 3) return null;
  // USP f2 rule: include at most 1 timepoint after both curves > 85%
  const trimmed = [];
  let over85Count = 0;
  for (const pr of pairs) {
    trimmed.push(pr);
    if (pr.R >= 85 && pr.T >= 85) {
      over85Count++;
      if (over85Count >= 1) break;
    }
  }
  const n = trimmed.length;
  const sumSq = trimmed.reduce((s, pr) => s + Math.pow(pr.R - pr.T, 2), 0);
  const f2 = 50 * Math.log10(100 / Math.sqrt(1 + sumSq / n));
  return { f2, nPoints: n, pass: f2 >= 50, pairs: trimmed };
}

function computeVierordtResults(model, p, uksStatsMap) {
  const v = p.vierordt || createDefaultVierordtConfig();
  const potX = computeEffectivePotency(v.stdX || p);
  const potY = computeEffectivePotency(v.stdY || p);
  const bLen = toNum(v.pathLength) || 1;
  const blk1 = toNum(v.blank1) || 0;
  const blk2 = toNum(v.blank2) || 0;

  let aX1 = toNum(v.ax1), aX2 = toNum(v.ax2), aY1 = toNum(v.ay1), aY2 = toNum(v.ay2);
  if (v.absSource !== 'manual_a1pct') {
    const cX = (toNum(v.stdX?.ws) > 0 && toNum(v.stdX?.ds) > 0 && isFinite(potX.pEff))
      ? (toNum(v.stdX.ws) / toNum(v.stdX.ds)) * (potX.pEff / 100) : NaN;
    const cY = (toNum(v.stdY?.ws) > 0 && toNum(v.stdY?.ds) > 0 && isFinite(potY.pEff))
      ? (toNum(v.stdY.ws) / toNum(v.stdY.ds)) * (potY.pEff / 100) : NaN;
    if (isFinite(cX) && cX > 0) {
      const a1 = toNum(v.stdX?.a1) - blk1, a2 = toNum(v.stdX?.a2) - blk2;
      if (isFinite(a1)) aX1 = (a1 / (cX * bLen)) * 10;
      if (isFinite(a2)) aX2 = (a2 / (cX * bLen)) * 10;
    }
    if (isFinite(cY) && cY > 0) {
      const a1 = toNum(v.stdY?.a1) - blk1, a2 = toNum(v.stdY?.a2) - blk2;
      if (isFinite(a1)) aY1 = (a1 / (cY * bLen)) * 10;
      if (isFinite(a2)) aY2 = (a2 / (cY * bLen)) * 10;
    }
  }
  const det = aX1 * aY2 - aY1 * aX2;
  const vm = {
    subMode: v.subMode || 'simultaneous',
    lambda1: v.lambda1 || '243',
    lambda2: v.lambda2 || '222',
    bLen, aX1, aX2, aY1, aY2,
    qX: aX1 > 0 ? aX2 / aX1 : NaN,
    qY: aY1 > 0 ? aY2 / aY1 : NaN,
    det
  };
  const validMatrix = isFinite(aX1) && isFinite(aX2) && isFinite(aY1) && isFinite(aY2) && Math.abs(det) > 1e-12;

  const solveForAnalyte = (idx) => {
    const sub = idx === 0 ? (v.stdX || {}) : (v.stdY || {});
    const pot = idx === 0 ? potX : potY;
    const diss = ensureDissCfg(p);
    const L = toNum(sub.labelClaim || p.labelClaim);
    const groupResults = [];

    (model.groups || []).forEach(g => {
      const tpRows = [];
      const vesselUnCorrHistory = new Map();
      (g.points || []).forEach(pt => {
        const effP = getEffectiveDissPointParams(pt, { ...sub, labelClaim: L }, p);
        const du = effP.duEff;
        const vs = toNum(diss.volSampling) || 0;
        const vmVal = effP.vm;
        const vesselCells = pt.reps.map((r, rIdx) => {
          const A1 = toNum(r.area) - blk1;
          const A2 = toNum(r.area2) - blk2;
          let calcConc = NaN, pctUncorr = NaN;
          if (validMatrix && isFinite(A1) && isFinite(A2)) {
            const c1Pct = idx === 0
              ? (A1 * aY2 - A2 * aY1) / (det * bLen)
              : (aX1 * A2 - aX2 * A1) / (det * bLen);
            const cuMgMl = c1Pct * 10; // A(1%,1cm) -> 10 mg/mL = 1% w/v
            calcConc = cuMgMl;
            if (isFinite(du) && du > 0 && isFinite(L) && L > 0) {
              pctUncorr = (cuMgMl * du / L) * pot.mrFactor * 100;
            }
          }
          const vNo = r.repNo || (rIdx + 1);
          const histKey = `${pt.phase || 'main'}::${vNo}`;
          const prevList = vesselUnCorrHistory.get(histKey) || [];
          let adjUnc = pctUncorr;
          let cumCorr = 0;
          if (isFinite(adjUnc) && prevList.length && vs > 0 && vmVal > 0 && diss.replaceMode !== 'none') {
            const priorSum = prevList.reduce((s, pv) => s + pv * (vs / vmVal), 0);
            if (diss.replaceMode === 'replace') {
              cumCorr = priorSum;
            } else if (diss.replaceMode === 'no_replace') {
              const vRemFactor = Math.max(0.05, (vmVal - prevList.length * vs) / vmVal);
              adjUnc = adjUnc * vRemFactor;
              cumCorr = priorSum;
            }
          }
          const pctDiss = isFinite(adjUnc) ? adjUnc + cumCorr : NaN;
          if (isFinite(pctUncorr)) {
            vesselUnCorrHistory.set(histKey, [...prevList, pctUncorr]);
          }
          return { rep: r, vesselNo: vNo, area: A1, area2: A2, calcConc, pctUncorr, cumCorr, pctDiss };
        });
        const vals = fin(vesselCells.map(c => c.pctDiss));
        tpRows.push({
          point: pt,
          pointName: pt.name,
          timeMin: pt.timeMin,
          phase: pt.phase || 'main',
          effParams: effP,
          vesselCells,
          avgPct: mean(vals),
          minPct: vals.length ? Math.min(...vals) : NaN,
          maxPct: vals.length ? Math.max(...vals) : NaN,
          sdPct: sdev(vals),
          rsdPct: rsdPct(vals)
        });
      });
      groupResults.push({ group: g, stdSt: null, groupMeta: getEffectiveGroupMeta(g), tpRows });
    });

    const Q = toNum(sub.qLimit || p.diss?.qLimit) || 80;
    const allCells = groupResults.flatMap(g => g.tpRows);
    const lastTp = allCells.length ? allCells[allCells.length - 1] : null;
    const stageEval = evaluateIrStage(lastTp ? fin(lastTp.vesselCells.map(c => c.pctDiss)) : [], Q, p.diss?.stageOverride);
    return {
      analyteName: sub.name || `Komponen ${idx + 1}`,
      profile: { ...sub, labelClaim: L },
      quantMode: 'vierordt',
      pot,
      L,
      stdStatsMap: {},
      groupResults,
      stageEval,
      specMin: Q,
      specMax: NaN,
      criteriaRows: [],
      overallPct: stageEval.avg,
      overallRsd: stageEval.rsd,
      overallMin: stageEval.min,
      overallMax: stageEval.max,
      allPass: stageEval.pass !== false
    };
  };

  const analyteResults = [solveForAnalyte(0), solveForAnalyte(1)];
  return {
    ...analyteResults[0],
    analyteResults,
    isVierordt: true,
    isFdc: true,
    vierordtMatrix: vm,
    uksStatsMap
  };
}

function computeSingleAnalyteResult({ model, p, profile, part, uksStatsMap, quantMode, useIs, isCompoundName, sumActive }) {
  const diss = ensureDissCfg(p);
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
    const cCfg = (profile && profile.calib) || p.calib || createDefaultCalibConfig();
    calibRes = computeLinearRegression(cCfg, part.stdSets[0], pot, { useIs });
  }

  const relType = diss.releaseType || 'IR';
  const groupResults = [];

  (part.groups || []).forEach(g => {
    const baseStdSet = (part.stdSets || []).find(s => s.id === g.stdId) || part.stdSets[0];
    const baseStdSt = baseStdSet ? stdStatsMap[baseStdSet.id] : null;
    const gMeta = getEffectiveGroupMeta(g);
    const vesselUnCorrHistory = new Map(); // phase::vesselNo -> [pctUncorr at prior timepoints]
    const tpRows = [];

    (g.points || []).forEach(pt => {
      const phase = pt.phase || 'main';
      // Prefer phase-matched standard (Acid vs Buffer) when available
      const phaseStdSet = (phase === 'acid' || phase === 'buffer')
        ? ((part.stdSets || []).find(s => s.stdPhase === phase || new RegExp(phase === 'acid' ? 'acid|asam' : 'buffer|dapar', 'i').test(s.name)) || baseStdSet)
        : baseStdSet;
      const stdSt = phaseStdSet ? stdStatsMap[phaseStdSet.id] : baseStdSt;
      const effP = getEffectiveDissPointParams(pt, profile, p);
      const L = isFinite(toNum(gMeta.labelClaimOverride)) ? toNum(gMeta.labelClaimOverride) : effP.L;
      const du = effP.duEff;
      const vm = effP.vm;
      const vs = toNum(diss.volSampling) || 0;

      // Group replicates by vesselNo to maintain clean cumulative history across timepoints
      const repList = pt.reps || [];
      const rawPerRep = repList.map((r, rIdx) => {
        const respVal = useIs ? toNum(r.respVal) : toNum(r.area);
        let pctUncorr = NaN;
        let calcConc = NaN;
        if (quantMode === 'calib_linear') {
          if (calibRes && calibRes.valid && isFinite(respVal) && isFinite(du) && du > 0 && isFinite(L) && L > 0) {
            const cuRaw = (respVal - calibRes.b) / calibRes.a;
            calcConc = cuRaw;
            const cuMgMl = calibRes.unit === 'ug/mL' ? (cuRaw / 1000) : cuRaw;
            if (isFinite(cuMgMl)) {
              pctUncorr = (cuMgMl * du / L) * pot.mrFactor * 100;
            }
          }
        } else if (stdSt && isFinite(stdSt.meanArea) && stdSt.meanArea > 0 && isFinite(stdSt.ws) && stdSt.ws > 0 && isFinite(stdSt.ds) && stdSt.ds > 0 && isFinite(respVal) && isFinite(du) && du > 0 && isFinite(L) && L > 0 && isFinite(pot.pEff) && pot.pEff > 0) {
          pctUncorr = (respVal / stdSt.meanArea) * (stdSt.ws / stdSt.ds) * (du / L) * pot.pEff * pot.mrFactor;
        }
        return { rep: r, vesselNo: r.repNo || (rIdx + 1), respVal, area: toNum(r.area), isArea: toNum(r.isArea), calcConc, pctUncorr, peakBreakdown: r.peakBreakdown };
      });

      // Compute prior timepoint sum per vessel
      const vesselPriorByV = new Map();
      rawPerRep.forEach(item => {
        const hk = `${phase}::${item.vesselNo}`;
        if (!vesselPriorByV.has(hk)) vesselPriorByV.set(hk, vesselUnCorrHistory.get(hk) || []);
      });

      const vesselCells = rawPerRep.map(item => {
        const hk = `${phase}::${item.vesselNo}`;
        const priorArr = vesselPriorByV.get(hk) || [];
        let adjUnc = item.pctUncorr;
        let cumCorr = 0;
        if (isFinite(adjUnc) && priorArr.length > 0 && vs > 0 && vm > 0 && diss.replaceMode !== 'none') {
          const sumPriorLost = priorArr.reduce((s, pv) => s + pv * (vs / vm), 0);
          if (diss.replaceMode === 'replace') {
            cumCorr = sumPriorLost;
          } else if (diss.replaceMode === 'no_replace') {
            const remFactor = Math.max(0.05, (vm - priorArr.length * vs) / vm);
            adjUnc = item.pctUncorr * remFactor;
            cumCorr = sumPriorLost;
          }
        }
        const pctDiss = isFinite(adjUnc) ? adjUnc + cumCorr : NaN;
        return { ...item, pctUncorr: item.pctUncorr, cumCorr, pctDiss };
      });

      // Update vessel history after processing all replicate injections at this timepoint
      const byVMean = new Map();
      vesselCells.forEach(c => {
        const hk = `${phase}::${c.vesselNo}`;
        if (!byVMean.has(hk)) byVMean.set(hk, []);
        if (isFinite(c.pctUncorr)) byVMean.get(hk).push(c.pctUncorr);
      });
      for (const [hk, arr] of byVMean.entries()) {
        if (arr.length) {
          const cur = vesselUnCorrHistory.get(hk) || [];
          vesselUnCorrHistory.set(hk, [...cur, mean(arr)]);
        }
      }

      const vals = fin(vesselCells.map(c => c.pctDiss));
      tpRows.push({
        point: pt,
        pointName: pt.name,
        timeMin: pt.timeMin,
        phase,
        stdSt,
        effParams: { ...effP, L },
        vesselCells,
        avgPct: mean(vals),
        minPct: vals.length ? Math.min(...vals) : NaN,
        maxPct: vals.length ? Math.max(...vals) : NaN,
        sdPct: sdev(vals),
        rsdPct: rsdPct(vals)
      });
    });

    groupResults.push({ group: g, stdSt: baseStdSt, groupMeta: gMeta, tpRows });
  });

  // Acceptance Evaluation according to Release Type (per group for multi-group IR/ER/non-paired DR)
  const qLimit = toNum((profile && profile.qLimit) || diss.qLimit) || 80;
  const acidMax = toNum((profile && profile.drAcidMax) || diss.drAcidMax) || 10;
  const bufQ = toNum((profile && profile.drBufferQ) || diss.drBufferQ) || 75;
  const erSpecs = (profile && Array.isArray(profile.erSpecs) && profile.erSpecs.length) ? profile.erSpecs : diss.erSpecs;

  const allTp = groupResults.flatMap(g => g.tpRows);
  const isPairedAcidBuffer = groupResults.length === 2
    && groupResults.some(gr => gr.tpRows.length && gr.tpRows.every(t => t.phase === 'acid'))
    && groupResults.some(gr => gr.tpRows.length && gr.tpRows.every(t => t.phase !== 'acid'));

  let stageEval = null;
  let acidEval = null;
  let bufEval = null;
  let endpointTp = null;

  // Evaluate SST via base helper
  const baseEval = evaluateAcceptanceCriteria({
    p, profile, model, stdSets: part.stdSets, uksSets: part.uksSets,
    stdStatsMap, uksStatsMap, groupResults: [], calibRes, quantMode
  });
  const criteriaRows = [...(baseEval.criteriaRows || [])];

  if (relType === 'DR_A' || relType === 'DR_B') {
    if (isPairedAcidBuffer || groupResults.length <= 1) {
      const acidTps = allTp.filter(t => t.phase === 'acid');
      const bufTps = allTp.filter(t => t.phase !== 'acid');
      const lastAcid = acidTps.length ? acidTps[acidTps.length - 1] : null;
      const lastBuf = bufTps.length ? bufTps[bufTps.length - 1] : null;
      acidEval = evaluateDrAcidStage(lastAcid ? fin(lastAcid.vesselCells.map(c => c.pctDiss)) : [], acidMax);
      bufEval = evaluateDrBufferStageOrIr(lastBuf ? fin(lastBuf.vesselCells.map(c => c.pctDiss)) : [], bufQ, diss.stageOverride);
      endpointTp = lastBuf || lastAcid;
      groupResults.forEach(gr => {
        if (gr.tpRows.length && gr.tpRows.every(t => t.phase === 'acid')) gr.stageEval = acidEval;
        else if (gr.tpRows.some(t => t.phase !== 'acid')) gr.stageEval = bufEval;
        else gr.stageEval = acidEval;
      });
      const drPass = (acidEval.pass === false || bufEval.pass === false)
        ? false
        : (acidEval.pass && bufEval.pass ? true : null);
      stageEval = {
        stage: `${acidEval.stage} / ${bufEval.stage}`,
        pass: drPass,
        statusText: `Acid (${acidEval.stage}): ${acidEval.pass === true ? 'MS' : (acidEval.pass === false ? 'TMS' : '–')} · Buffer (${bufEval.stage}): ${bufEval.pass === true ? 'MS' : (bufEval.pass === false ? 'TMS' : '–')}`,
        avg: lastBuf ? lastBuf.avgPct : (lastAcid ? lastAcid.avgPct : NaN),
        min: lastBuf ? lastBuf.minPct : (lastAcid ? lastAcid.minPct : NaN),
        max: lastBuf ? lastBuf.maxPct : (lastAcid ? lastAcid.maxPct : NaN),
        rsd: lastBuf ? lastBuf.rsdPct : (lastAcid ? lastAcid.rsdPct : NaN),
        Q: bufQ
      };
      criteriaRows.push({
        component: 'Disolusi',
        componentGroup: 'Disolusi',
        parameter: `Tahap Acid (${acidEval.stage})`,
        resultText: isFinite(acidEval.max) ? `Max ${fmt(acidEval.max, 1)}% (Avg ${fmt(acidEval.avg, 1)}%)` : '–',
        criteriaText: `Maks ${fmt(acidMax, 1)}% tiap unit`,
        pass: acidEval.pass,
        kind: 'diss_acid'
      });
      criteriaRows.push({
        component: '',
        componentGroup: 'Disolusi',
        parameter: `Tahap Buffer (${bufEval.stage})`,
        resultText: isFinite(bufEval.avg) ? `Avg ${fmt(bufEval.avg, 1)}% (Min ${fmt(bufEval.min, 1)}%)` : '–',
        criteriaText: `${bufEval.stage}: Q = ${fmt(bufQ, 0)}%`,
        pass: bufEval.pass,
        kind: 'diss_buffer'
      });
    } else {
      const epValsAll = [];
      groupResults.forEach((gr, gi) => {
        const gAcidTps = gr.tpRows.filter(t => t.phase === 'acid');
        const gBufTps = gr.tpRows.filter(t => t.phase !== 'acid');
        const lastA = gAcidTps.length ? gAcidTps[gAcidTps.length - 1] : null;
        const lastB = gBufTps.length ? gBufTps[gBufTps.length - 1] : null;
        const gAE = lastA ? evaluateDrAcidStage(fin(lastA.vesselCells.map(c => c.pctDiss)), acidMax) : null;
        const gBE = lastB ? evaluateDrBufferStageOrIr(fin(lastB.vesselCells.map(c => c.pctDiss)), bufQ, diss.stageOverride) : null;
        gr.endpointTp = lastB || lastA;
        if (gr.endpointTp) epValsAll.push(...fin(gr.endpointTp.vesselCells.map(c => c.pctDiss)));
        const gPass = (gAE?.pass === false || gBE?.pass === false) ? false : ((gAE ? gAE.pass : true) && (gBE ? gBE.pass : true) ? true : null);
        const stLabel = gAE && gBE ? `${gAE.stage}/${gBE.stage}` : (gBE?.stage || gAE?.stage || 'B1');
        gr.stageEval = {
          stage: stLabel,
          pass: gPass,
          statusText: `${gAE ? `Acid: ${gAE.pass === true ? 'MS' : (gAE.pass === false ? 'TMS' : '–')}` : ''}${gAE && gBE ? ' · ' : ''}${gBE ? `Buffer: ${gBE.pass === true ? 'MS' : (gBE.pass === false ? 'TMS' : '–')}` : ''}`,
          avg: lastB ? lastB.avgPct : (lastA ? lastA.avgPct : NaN),
          min: lastB ? lastB.minPct : (lastA ? lastA.minPct : NaN),
          max: lastB ? lastB.maxPct : (lastA ? lastA.maxPct : NaN),
          rsd: lastB ? lastB.rsdPct : (lastA ? lastA.rsdPct : NaN),
          Q: bufQ
        };
        if (gAE) {
          criteriaRows.push({
            component: gi === 0 ? 'Disolusi' : '',
            componentGroup: 'Disolusi',
            parameter: `${gr.group.name} — Acid (${gAE.stage})`,
            resultText: isFinite(gAE.max) ? `Max ${fmt(gAE.max, 1)}% (Avg ${fmt(gAE.avg, 1)}%)` : '–',
            criteriaText: `Maks ${fmt(acidMax, 1)}% tiap unit`,
            pass: gAE.pass,
            kind: 'diss_acid'
          });
        }
        if (gBE) {
          criteriaRows.push({
            component: (!gAE && gi === 0) ? 'Disolusi' : '',
            componentGroup: 'Disolusi',
            parameter: `${gr.group.name} — Buffer (${gBE.stage})`,
            resultText: isFinite(gBE.avg) ? `Avg ${fmt(gBE.avg, 1)}% (Min ${fmt(gBE.min, 1)}%)` : '–',
            criteriaText: `${gBE.stage}: Q = ${fmt(bufQ, 0)}%`,
            pass: gBE.pass,
            kind: 'diss_buffer'
          });
        }
      });
      const anyFail = groupResults.some(g => g.stageEval?.pass === false);
      const allOk = groupResults.every(g => g.stageEval?.pass === true);
      const passCount = groupResults.filter(g => g.stageEval?.pass === true).length;
      const failNames = groupResults.filter(g => g.stageEval?.pass === false).map(g => g.group.name);
      const uniqStages = [...new Set(groupResults.map(g => g.stageEval?.stage).filter(Boolean))];
      const stAgg = uniqStages.length === 1 ? uniqStages[0] : uniqStages.join('/');
      stageEval = {
        stage: stAgg || 'A1/B1',
        pass: anyFail ? false : (allOk ? true : null),
        statusText: `${passCount}/${groupResults.length} Kelompok Memenuhi DR (${stAgg || 'A1/B1'})`,
        nextStep: anyFail ? `Periksa kelompok tidak memenuhi syarat: ${failNames.join(', ')}` : '',
        avg: mean(epValsAll),
        min: epValsAll.length ? Math.min(...epValsAll) : NaN,
        max: epValsAll.length ? Math.max(...epValsAll) : NaN,
        rsd: rsdPct(epValsAll),
        Q: bufQ
      };
      endpointTp = groupResults[0]?.endpointTp || null;
    }
  } else if (relType === 'ER') {
    groupResults.forEach(gr => {
      const se = evaluateErStage(gr.tpRows, erSpecs);
      const ep = gr.tpRows.length ? gr.tpRows[gr.tpRows.length - 1] : null;
      const epVals = ep ? fin(ep.vesselCells.map(c => c.pctDiss)) : [];
      se.avg = mean(epVals);
      se.min = epVals.length ? Math.min(...epVals) : NaN;
      se.max = epVals.length ? Math.max(...epVals) : NaN;
      se.rsd = rsdPct(epVals);
      se.Q = toNum(erSpecs[erSpecs.length - 1]?.min);
      gr.endpointTp = ep;
      gr.stageEval = se;
    });
    if (groupResults.length === 1) {
      stageEval = groupResults[0].stageEval;
      endpointTp = groupResults[0].endpointTp;
      (stageEval.details || []).forEach((d, di) => {
        const boundTxt = (isFinite(d.lo) && isFinite(d.hi))
          ? `${fmt(d.lo, 0)}–${fmt(d.hi, 0)}%`
          : (isFinite(d.lo) ? `≥ ${fmt(d.lo, 0)}%` : `≤ ${fmt(d.hi, 0)}%`);
        criteriaRows.push({
          component: di === 0 ? 'Disolusi ER' : '',
          componentGroup: 'Disolusi ER',
          parameter: `${stageEval.stage} @ ${d.sp.label || d.sp.time + ' mnt'}`,
          resultText: isFinite(d.avg) ? `Avg ${fmt(d.avg, 1)}% (${fmt(d.min, 1)}–${fmt(d.max, 1)}%)` : '–',
          criteriaText: boundTxt,
          pass: d.pass,
          kind: 'diss_er'
        });
      });
    } else if (groupResults.length >= 2) {
      const epValsAll = [];
      groupResults.forEach((gr, gi) => {
        if (gr.endpointTp) epValsAll.push(...fin(gr.endpointTp.vesselCells.map(c => c.pctDiss)));
        (gr.stageEval.details || []).forEach((d, di) => {
          const boundTxt = (isFinite(d.lo) && isFinite(d.hi))
            ? `${fmt(d.lo, 0)}–${fmt(d.hi, 0)}%`
            : (isFinite(d.lo) ? `≥ ${fmt(d.lo, 0)}%` : `≤ ${fmt(d.hi, 0)}%`);
          criteriaRows.push({
            component: (gi === 0 && di === 0) ? 'Disolusi ER' : '',
            componentGroup: 'Disolusi ER',
            parameter: `${gr.group.name} — ${gr.stageEval.stage} @ ${d.sp.label || d.sp.time + ' mnt'}`,
            resultText: isFinite(d.avg) ? `Avg ${fmt(d.avg, 1)}% (${fmt(d.min, 1)}–${fmt(d.max, 1)}%)` : '–',
            criteriaText: boundTxt,
            pass: d.pass,
            kind: 'diss_er'
          });
        });
      });
      const anyFail = groupResults.some(g => g.stageEval?.pass === false);
      const allOk = groupResults.every(g => g.stageEval?.pass === true);
      const passCount = groupResults.filter(g => g.stageEval?.pass === true).length;
      const failNames = groupResults.filter(g => g.stageEval?.pass === false).map(g => g.group.name);
      const uniqStages = [...new Set(groupResults.map(g => g.stageEval?.stage).filter(Boolean))];
      const stAgg = uniqStages.length === 1 ? uniqStages[0] : uniqStages.join('/');
      stageEval = {
        stage: stAgg || 'L1',
        pass: anyFail ? false : (allOk ? true : null),
        statusText: `${passCount}/${groupResults.length} Kelompok Memenuhi ${stAgg || 'L1'} (ER)`,
        nextStep: anyFail ? `Lanjut tahap / periksa: ${failNames.join(', ')}` : '',
        avg: mean(epValsAll),
        min: epValsAll.length ? Math.min(...epValsAll) : NaN,
        max: epValsAll.length ? Math.max(...epValsAll) : NaN,
        rsd: rsdPct(epValsAll),
        Q: toNum(erSpecs[erSpecs.length - 1]?.min)
      };
      endpointTp = groupResults[0]?.endpointTp || null;
    } else {
      stageEval = evaluateErStage([], erSpecs);
      endpointTp = null;
    }
  } else {
    const evalT = toNum(diss.evalTime);
    groupResults.forEach(gr => {
      const ep = (isFinite(evalT) && gr.tpRows.find(t => Math.abs((t.timeMin || 0) - evalT) < 0.5))
        || (gr.tpRows.length ? gr.tpRows[gr.tpRows.length - 1] : null);
      const epVals = ep ? fin(ep.vesselCells.map(c => c.pctDiss)) : [];
      gr.endpointTp = ep;
      gr.stageEval = evaluateIrStage(epVals, qLimit, diss.stageOverride);
    });
    if (groupResults.length === 1) {
      stageEval = groupResults[0].stageEval;
      endpointTp = groupResults[0].endpointTp;
      const qReqTxt = stageEval.stage === 'S1'
        ? `Tiap unit ≥ Q+5% (${fmt(qLimit + 5, 1)}%)`
        : (stageEval.stage === 'S2'
          ? `Avg ≥ ${fmt(qLimit, 1)}%, tiada unit < ${fmt(qLimit - 15, 1)}%`
          : `Avg ≥ ${fmt(qLimit, 1)}%, ≤2 unit < ${fmt(qLimit - 15, 1)}%, tiada < ${fmt(qLimit - 25, 1)}%`);
      criteriaRows.push({
        component: 'Disolusi',
        componentGroup: 'Disolusi',
        parameter: `% Terlarut (${stageEval.stage}${endpointTp ? ' @ ' + endpointTp.pointName : ''})`,
        resultText: isFinite(stageEval.avg) ? `Avg ${fmt(stageEval.avg, 1)}% (Min ${fmt(stageEval.min, 1)}%, Max ${fmt(stageEval.max, 1)}%)` : '–',
        criteriaText: qReqTxt,
        pass: stageEval.pass,
        kind: 'diss_ir'
      });
    } else if (groupResults.length >= 2) {
      const epValsAll = [];
      groupResults.forEach((gr, gi) => {
        if (gr.endpointTp) epValsAll.push(...fin(gr.endpointTp.vesselCells.map(c => c.pctDiss)));
        const se = gr.stageEval;
        const qReqTxt = se.stage === 'S1'
          ? `Tiap unit ≥ Q+5% (${fmt(qLimit + 5, 1)}%)`
          : (se.stage === 'S2'
            ? `Avg ≥ ${fmt(qLimit, 1)}%, tiada unit < ${fmt(qLimit - 15, 1)}%`
            : `Avg ≥ ${fmt(qLimit, 1)}%, ≤2 unit < ${fmt(qLimit - 15, 1)}%, tiada < ${fmt(qLimit - 25, 1)}%`);
        const tpTag = gr.endpointTp && gr.endpointTp.pointName !== 'Utama' ? ` @ ${gr.endpointTp.pointName}` : '';
        criteriaRows.push({
          component: gi === 0 ? 'Disolusi' : '',
          componentGroup: 'Disolusi',
          parameter: `${gr.group.name} (${se.stage}${tpTag})`,
          resultText: isFinite(se.avg) ? `Avg ${fmt(se.avg, 1)}% (Min ${fmt(se.min, 1)}%, Max ${fmt(se.max, 1)}%)` : '–',
          criteriaText: qReqTxt,
          pass: se.pass,
          kind: 'diss_ir'
        });
      });
      const anyFail = groupResults.some(g => g.stageEval?.pass === false);
      const allOk = groupResults.every(g => g.stageEval?.pass === true);
      const passCount = groupResults.filter(g => g.stageEval?.pass === true).length;
      const failNames = groupResults.filter(g => g.stageEval?.pass === false).map(g => g.group.name);
      const uniqStages = [...new Set(groupResults.map(g => g.stageEval?.stage).filter(Boolean))];
      const stAgg = uniqStages.length === 1 ? uniqStages[0] : uniqStages.join('/');
      stageEval = {
        stage: stAgg || 'S1',
        pass: anyFail ? false : (allOk ? true : null),
        statusText: `${passCount}/${groupResults.length} Kelompok Memenuhi ${stAgg || 'S1'} (Q=${fmt(qLimit, 0)}%)`,
        nextStep: anyFail ? `Kelompok tidak memenuhi syarat: ${failNames.join(', ')}` : '',
        avg: mean(epValsAll),
        min: epValsAll.length ? Math.min(...epValsAll) : NaN,
        max: epValsAll.length ? Math.max(...epValsAll) : NaN,
        rsd: rsdPct(epValsAll),
        Q: qLimit
      };
      endpointTp = groupResults[0]?.endpointTp || null;
    } else {
      stageEval = evaluateIrStage([], qLimit, diss.stageOverride);
      endpointTp = null;
    }
  }

  const sstFail = criteriaRows.some(c => c.pass === false);
  // Multi-curve f2 similarity comparison
  const f2Comparisons = [];
  if (groupResults.length >= 2) {
    const curves = groupResults.map(gr => ({
      name: gr.group.name,
      pts: gr.tpRows.filter(t => isFinite(t.timeMin) && isFinite(t.avgPct)).map(t => ({ timeMin: t.timeMin, avgPct: t.avgPct }))
    })).filter(c => c.pts.length >= 3);
    if (curves.length >= 2) {
      for (let i = 1; i < curves.length; i++) {
        const sim = computeSimilarityF2(curves[0].pts, curves[i].pts);
        if (sim) f2Comparisons.push({ refName: curves[0].name, testName: curves[i].name, ...sim });
      }
    }
  }

  return {
    analyteName: profile ? profile.name : (p.stdName || 'Zat Aktif'),
    profile: profile || p,
    quantMode,
    useIs,
    sumActive,
    isCompoundName,
    pot,
    stdStatsMap,
    calibResult: calibRes,
    groupResults,
    endpointTp,
    stageEval,
    acidEval,
    bufEval,
    relType,
    qLimit,
    specMin: qLimit,
    specMax: NaN,
    f2Comparisons,
    criteriaRows,
    overallPct: stageEval.avg,
    overallRsd: stageEval.rsd,
    overallMin: stageEval.min,
    overallMax: stageEval.max,
    allPass: !sstFail && stageEval.pass !== false
  };
}

function evaluateDrBufferStageOrIr(vals, bufQ, forcedStage) {
  const ir = evaluateIrStage(vals, bufQ, forcedStage);
  const bStage = ir.stage.replace(/^S/, 'B');
  return { ...ir, stage: bStage, statusText: ir.statusText.replace(/\bS([123])\b/g, 'B$1') };
}

function computeAssayResults() {
  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const p = S.params || createBlankParams();
  ensureDissCfg(p);

  const uksStatsMap = {};
  (model.uksSets || []).forEach(u => { uksStatsMap[u.id] = computeUksStats(u); });

  if (p.quantMode === 'vierordt') {
    return computeVierordtResults(model, p, uksStatsMap);
  }

  if (model.isFdc && Array.isArray(model.analyteModels) && model.analyteModels.length >= 2) {
    const analyteResults = model.analyteModels.map(am => computeSingleAnalyteResult({
      model, p, profile: am.profile, part: am, uksStatsMap,
      quantMode: p.quantMode === 'calib_linear' ? 'calib_linear' : 'external_std',
      useIs: model.isActive, isCompoundName: model.isCompoundName, sumActive: model.sumActive
    }));
    const primary = analyteResults[S._activeP4AnalyteIdx || 0] || analyteResults[0];
    return {
      ...primary,
      analyteResults,
      isFdc: true,
      uksStatsMap,
      allPass: analyteResults.every(a => a.allPass)
    };
  }

  const single = computeSingleAnalyteResult({
    model, p, profile: null, part: model, uksStatsMap,
    quantMode: p.quantMode === 'calib_linear' ? 'calib_linear' : 'external_std',
    useIs: model.isActive, isCompoundName: model.isCompoundName, sumActive: model.sumActive
  });
  return { ...single, analyteResults: [single], isFdc: false, uksStatsMap };
}

// ==================== STEP 1 SCENARIO & RELEASE BAR ====================
function renderScenarioBarStep1() {
  const barBox = $('#scenarioBarStep1');
  const slotBox = $('#vierordtUploadSlotBar');
  if (!barBox) return;
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);

  const relOptions = [
    { id: 'IR', label: 'IR (Pelepasan Segera · S1–S3)' },
    { id: 'DR_A', label: 'DR Enterik Method A (Acid + Buffer)' },
    { id: 'DR_B', label: 'DR Enterik Method B (Drain & Buffer)' },
    { id: 'ER', label: 'ER Lepas Lambat (L1–L3)' }
  ];
  const scList = [
    { id: 'auto', label: 'Otomatis', hint: 'Deteksi otomatis dari file injeksi' },
    { id: 'single', label: 'Standar Eksternal', hint: '1-titik standar eksternal (Ws/Ds)' },
    { id: 'fdc', label: 'FDC / Multi-Analit', hint: '2+ zat aktif dalam 1 sediaan' },
    { id: 'sum_peaks', label: 'Gabung Puncak', hint: 'Isomer / Epimer / penjumlahan puncak' },
    { id: 'calib', label: 'Kurva Kalibrasi', hint: 'Regresi linear multi-titik (y = ax + b)' },
    { id: 'is', label: 'Internal Std (IS)', hint: 'Koreksi rasio area analit / Baku Dalam' },
    { id: 'vierordt', label: 'UV-Vis 2λ (Vierordt)', hint: '2 komponen simultan / Q-Absorbance' }
  ];
  const activeScId = p.quantMode === 'vierordt' ? 'vierordt' : (p.quantMode === 'calib_linear' ? 'calib' : (p.peakMode !== 'auto' ? p.peakMode : (p.scenarioHint || 'auto')));
  const activeMeta = scList.find(s => s.id === activeScId) || scList[0];

  barBox.innerHTML = '';
  barBox.append(
    h('div', { class: 'scenario-bar' },
      h('div', { style: 'width:100%;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:8px;border-bottom:1px dashed var(--line)' },
        h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
          h('strong', { style: 'font-size:12px' }, 'Tipe Pelepasan (USP <711>):'),
          h('div', { class: 'diss-seg' },
            relOptions.map(o => h('button', {
              type: 'button',
              class: diss.releaseType === o.id ? 'on' : '',
              onclick: () => {
                diss.releaseType = o.id;
                rebuild();
              }
            }, o.label))
          )
        ),
        h('span', { class: 'small muted' }, 'Zona sampling (Awal/Tengah/Akhir, Atas/Bawah) otomatis dipisahkan.')
      ),
      h('div', { style: 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap' },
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
              if (sc.id === 'vierordt') { p.quantMode = 'vierordt'; p.peakMode = 'auto'; }
              else if (sc.id === 'calib') { p.quantMode = 'calib_linear'; p.peakMode = 'auto'; }
              else if (['fdc', 'sum_peaks', 'is', 'single'].includes(sc.id)) { p.quantMode = 'external_std'; p.peakMode = sc.id; }
              else { p.quantMode = 'external_std'; p.peakMode = 'auto'; }
              rebuild();
            }
          }, sc.label))
        )
      )
    )
  );

  if (!slotBox) return;
  slotBox.innerHTML = '';
  if (p.quantMode === 'vierordt') {
    const v = p.vierordt || (p.vierordt = createDefaultVierordtConfig());
    const fiL1 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, hidden: true, onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l1'; }); if (fs.length) await addUploadedFiles(fs); } });
    const fiL2 = h('input', { type: 'file', accept: '.pdf,.csv,.txt', multiple: true, hidden: true, onchange: async e => { const fs = Array.from(e.target.files || []); e.target.value = ''; fs.forEach(f => { S.vierordtFileRole[f.name] = 'l2'; }); if (fs.length) await addUploadedFiles(fs); } });
    slotBox.append(
      h('div', { class: 'scenario-bar', style: 'background:var(--accent-soft);border-color:var(--accent-line)' },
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
          fiL1, fiL2,
          h('button', { type: 'button', class: 'btn small', onclick: () => fiL1.click() }, `Unggah λ1 (${v.lambda1 || '243'} nm)`),
          h('button', { type: 'button', class: 'btn small', onclick: () => fiL2.click() }, `Unggah λ2 (${v.lambda2 || '222'} nm)`)
        )
      )
    );
  }
}

// ==================== STEP 2: PERIKSA SEKUENS DISOLUSI ====================
function openEmptyStructureModal() {
  const gInp = h('input', { type: 'text', value: 'Disolusi', placeholder: 'Misal: Batch Uji / Acid / Disolusi' });
  const tpInp = h('input', { type: 'text', value: '15, 30, 45', placeholder: 'Misal: 15, 30, 45 (menit)' });
  const nVInp = h('input', { type: 'number', value: '6', min: '1', max: '24' });

  const overlay = h('div', {
    role: 'dialog', 'aria-modal': 'true',
    style: 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:16px',
    onclick: () => overlay.remove()
  });
  const card = h('div', {
    class: 'card',
    style: 'max-width:440px;width:100%;padding:18px 20px;margin:0',
    onclick: e => e.stopPropagation()
  },
    h('h3', { style: 'margin-top:0' }, 'Buat Kerangka Tabel Disolusi Manual'),
    h('p', { class: 'muted small' }, 'Buat struktur Vessel (V1–V6 / S2 / S3) & Titik Waktu kosong untuk diisi area secara manual.'),
    h('div', { class: 'grid', style: 'grid-template-columns:1fr;gap:10px' },
      h('label', { class: 'f' }, 'Nama Kelompok / Batch / Zona', gInp),
      h('label', { class: 'f' }, 'Titik Waktu (menit, pisahkan koma)', tpInp),
      h('label', { class: 'f' }, 'Jumlah Vessel per Titik Waktu (1–24)', nVInp)
    ),
    h('div', { class: 'row', style: 'justify-content:flex-end;gap:8px;margin-top:14px' },
      h('button', { type: 'button', class: 'btn', onclick: () => overlay.remove() }, 'Batal'),
      h('button', {
        type: 'button', class: 'btn primary',
        onclick: () => {
          const gName = (gInp.value || 'Disolusi').trim();
          const times = (tpInp.value || '45').split(/[,;\s]+/).map(x => toNum(x)).filter(x => isFinite(x) && x > 0);
          const nV = Math.max(1, Math.min(24, parseInt(nVInp.value, 10) || 6));
          const pts = (times.length ? times : [45]).map(t => ({
            name: `${fmtSmartNum(t)} mnt`,
            timeMin: t,
            phase: 'main',
            nReps: nV
          }));
          S.customGroups = S.customGroups || [];
          S.customGroups.push({ id: `grp_m_${Date.now()}`, name: gName, points: pts });
          overlay.remove();
          rebuild();
        }
      }, 'Buat Kerangka')
    )
  );
  overlay.append(card);
  document.body.append(overlay);
}

function renderCheck() {
  const box = $('#p2body');
  if (!box) return;
  box.innerHTML = '';
  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const isCalib = p.quantMode === 'calib_linear';
  const isVierordt = p.quantMode === 'vierordt';
  const isIs = Boolean(model.isActive);
  const isSum = Boolean(model.sumActive);
  const vCfg = p.vierordt || createDefaultVierordtConfig();
  const rsdLim = toNum(p.critRsdMax) || 2.0;

  if (!model.stdSets.length && !(model.uksSets && model.uksSets.length) && !model.groups.length && !model.unassigned.length) {
    box.append(
      h('div', { class: 'card', style: 'text-align:center;padding:28px 20px' },
        h('h3', { style: 'margin-top:0' }, 'Belum Ada Data Injeksi Disolusi Terbaca'),
        h('p', { class: 'muted small' }, 'Silakan unggah sekuens standar & vessel disolusi pada Langkah 1, atau buat kerangka tabel manual.'),
        h('div', { class: 'row', style: 'justify-content:center;gap:8px' },
          h('button', { type: 'button', class: 'btn primary small', onclick: () => go(1) }, '← Kembali ke Unggah Data'),
          h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Buat Kerangka Vessel Manual'),
          isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualVierordtRow() }, '+ Baris Sampel 2λ') : null
        )
      )
    );
    return;
  }

  // Calibration Suggestion Banner
  if (model.calibSuggestion && !isCalib) {
    box.append(
      h('div', { class: 'banner', style: 'background:var(--accent-soft);border-color:var(--accent-line);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px' },
        h('div', null, h('b', null, 'Terdeteksi Kurva Kalibrasi Multi-Level: '), `${model.calibSuggestion.levelCount} level standar. Aktifkan mode y = ax + b?`),
        h('button', { type: 'button', class: 'btn primary small', onclick: () => { p.quantMode = 'calib_linear'; p.scenarioHint = 'calib'; rebuild(); } }, 'Aktifkan Kurva Kalibrasi')
      )
    );
  }

  const hasFdcTabs = Boolean(model.isFdc && Array.isArray(model.analyteModels) && model.analyteModels.length >= 2);
  const activeIdx = hasFdcTabs ? Math.min(S._activeAnalyteIdx || 0, model.analyteModels.length - 1) : 0;
  const activeAm = hasFdcTabs ? model.analyteModels[activeIdx] : null;
  const viewStdSets = activeAm ? activeAm.stdSets : model.stdSets;
  const viewGroups = activeAm ? activeAm.groups : model.groups;

  const pdfBtnsFor = (filesList) => {
    const uniq = [...new Set((filesList || []).filter(Boolean))];
    return uniq.map(fn => {
      const fe = (S.files || []).find(x => x && x.name === fn);
      return (fe && fe.kind === 'pdf' && typeof makePdfPreviewBtn === 'function')
        ? makePdfPreviewBtn(fe.name, { entry: fe, isXs: true }) : null;
    }).filter(Boolean);
  };

  // Readiness Checklist (matching Assay & BU/CU)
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
      const st = computeStdStats(s, { useIs: isIs });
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
    checks.push({ lvl: 'err', msg: 'Belum ada kelompok vessel disolusi yang terpetakan.' });
  } else {
    viewGroups.forEach(g => {
      const reps = (g.points || []).flatMap(pt => pt.reps);
      const filled = reps.filter(r => isFinite(toNum(r.area))).length;
      const lvl = filled === reps.length && reps.length > 0 ? 'ok' : (filled > 0 ? 'warn' : 'err');
      checks.push({ lvl, msg: `${g.name}: ${g.points.length} titik waktu · ${filled}/${reps.length} vessel terisi` });
    });
  }
  if (model.unassigned && model.unassigned.length) {
    checks.push({ lvl: 'warn', msg: `${model.unassigned.length} baris injeksi belum terpetakan (periksa kotak paling bawah atau klik Kamus & AI).` });
  }

  const deletedCount = Object.values(S.rowEdits || {}).filter(e => e && e._deleted).length;
  const relOpts = [
    { id: 'IR', label: 'IR (S1–S3)' },
    { id: 'DR_A', label: 'DR Method A' },
    { id: 'DR_B', label: 'DR Method B' },
    { id: 'ER', label: 'ER (L1–L3)' }
  ];

  // Top mode banner + Readiness summary card (matching BU/CU & Assay)
  box.append(
    h('div', { class: 'diss-mode-banner' },
      h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
        h('div', { class: 'diss-seg' },
          relOpts.map(o => h('button', {
            type: 'button', class: diss.releaseType === o.id ? 'on' : '',
            onclick: () => { diss.releaseType = o.id; rebuild(); }
          }, o.label))
        ),
        h('span', { class: 'badge info small' }, `${(viewStdSets || []).length} Standar · ${(viewGroups || []).length} Kelompok`)
      ),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'btn small', onclick: () => openEmptyStructureModal() }, '+ Kerangka Vessel'),
        h('button', { type: 'button', class: 'btn primary small', onclick: () => go(3) }, 'Lanjut Parameter →')
      )
    ),
    h('div', { class: 'card' },
      h('div', { class: 'mhead' },
        h('h2', { style: 'margin:0' }, 'Ringkasan Kesiapan Data'),
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          deletedCount > 0 ? h('button', { type: 'button', class: 'btn small', onclick: () => restoreDeletedRows() }, `↺ Pulihkan (${deletedCount})`) : null,
          isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualVierordtRow() }, '+ Tambah Baris 2λ') : null,
          h('button', { type: 'button', class: 'btn small', onclick: () => addManualUksInjection() }, '+ Tambah UKS (SST)'),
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

  // Multi-Analyte FDC Switcher
  if (hasFdcTabs) {
    box.append(h('div', { class: 'subtab-bar', style: 'margin:4px 0 10px' },
      model.analyteModels.map((am, idx) => h('button', {
        type: 'button', class: 'subtab-pill' + (activeIdx === idx ? ' active' : ''),
        onclick: () => { S._activeAnalyteIdx = idx; renderCheck(); }
      }, `Analit ${idx + 1}: ${am.profile.name || `Komponen ${idx + 1}`}`))
    ));
  }

  // UKS Cards
  (model.uksSets || []).forEach(u => {
    const ust = computeUksStats(u);
    box.append(
      h('div', { class: 'card review-card is-uks' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
          h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
            h('span', { class: 'badge ref small' }, '*UKS (SST)'),
            h('h2', { style: 'margin:0' }, u.name),
            ...pdfBtnsFor(u.sourceFiles || [u.file])
          ),
          h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
            h('span', { class: 'small muted' }, [
              `${ust.n} inj`,
              isFinite(ust.meanTail) ? `TF ${fmt(ust.meanTail, 2)}` : '',
              isFinite(ust.meanRes) ? `Rs ${fmt(ust.meanRes, 1)}` : '',
              isFinite(ust.meanPv) ? `p/v ${fmt(ust.meanPv, 1)}` : '',
              isFinite(ust.meanPlates) ? `N ${fmt(ust.meanPlates, 0)}` : ''
            ].filter(Boolean).join(' · ')),
            h('button', { type: 'button', class: 'btn small', onclick: () => addManualUksInjection(u) }, '+ Injeksi UKS')
          )
        ),
        h('div', { class: 'tblwrap', style: 'margin:0' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null,
              h('th', { class: 'ctr' }, 'No.'), h('th', { class: 'lft' }, 'Nama Injeksi'),
              h('th', { class: 'ctr' }, 'RT'), h('th', { class: 'num' }, 'Area'),
              h('th', { class: 'ctr' }, 'Tailing'), h('th', { class: 'ctr' }, 'Plates (N)'), h('th', { class: 'ctr' }, 'Aksi')
            )),
            h('tbody', null, u.rows.map((r, i) => h('tr', null,
              h('td', { class: 'ctr' }, i + 1),
              h('td', { class: 'lft' }, h('input', { type: 'text', value: r.name || '', style: 'width:100%;min-width:160px', onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); rebuild(); } })),
              h('td', { class: 'ctr' }, isFinite(r.rt) ? fmt(r.rt, 3) : '–'),
              h('td', { class: 'num' }, isFinite(r.area) ? fmt(r.area, 4) : '–'),
              h('td', { class: 'ctr' }, isFinite(r.tail) ? fmt(r.tail, 2) : '–'),
              h('td', { class: 'ctr' }, isFinite(r.plates) ? fmt(r.plates, 0) : '–'),
              h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'btn small', title: 'Hapus / abaikan baris', onclick: () => removeRowByKey(r.rowKey) }, '✕'))
            )))
          )
        )
      )
    );
  });

  // Std Cards with 5-cell KPI strip (matching Assay & BU/CU)
  (viewStdSets || []).forEach(s => {
    const st = computeStdStats(s, { useIs: isIs });
    const rsdOk = isFinite(st.rsdArea) && st.rsdArea <= rsdLim;
    const pdfBtns = pdfBtnsFor(s.sourceFiles || [s.file]);
    box.append(
      h('div', { class: 'card review-card is-std' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
          h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
            h('span', { class: 'badge info small' }, '*STANDAR'),
            h('h2', { style: 'margin:0' }, s.name),
            s.file ? h('span', { class: 'small muted' }, `Sumber: ${s.file}`) : null,
            ...pdfBtns
          ),
          h('div', { class: 'row', style: 'gap:5px;flex-wrap:wrap' },
            !isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsMid') }, '+ BS Mid') : null,
            !isVierordt ? h('button', { type: 'button', class: 'btn small', onclick: () => addManualBracketingRow(s, 'bsEnd') }, '+ BS End') : null,
            h('button', { type: 'button', class: 'btn small', onclick: () => addManualStdInjection(s) }, '+ Injeksi Std')
          )
        ),
        !isCalib ? h('div', { class: 'std-stat-strip', style: 'margin-bottom:10px' },
          h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, isIs ? 'Rata-Rata Rasio' : 'Rata-Rata Area Standar'), h('span', { class: 'val' }, isFinite(st.meanArea) ? fmt(st.meanArea, 4) : '–')),
          h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'SD Area'), h('span', { class: 'val' }, isFinite(st.sdArea) ? fmt(st.sdArea, 4) : '–')),
          h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, `%RSD Area (≤ ${fmt(rsdLim, 1)}%)`), h('span', { class: 'val', style: isFinite(st.rsdArea) ? `color:${rsdOk ? 'var(--ok)' : 'var(--err)'}` : '' }, isFinite(st.rsdArea) ? `${fmt(st.rsdArea, 2)}%` : '–')),
          h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'Rata-Rata Tailing Factor'), h('span', { class: 'val' }, isFinite(st.meanTail) ? fmt(st.meanTail, 2) : '–')),
          h('div', { class: 'std-stat-item' }, h('span', { class: 'lbl' }, 'Rata-Rata Theoretical Plates'), h('span', { class: 'val' }, isFinite(st.meanPlates) ? fmt(st.meanPlates, 0) : '–'))
        ) : null,
        h('div', { class: 'tblwrap', style: 'margin:0' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null,
              h('th', { class: 'ctr' }, 'No.'),
              h('th', { class: 'lft' }, 'Nama Injeksi'),
              isCalib ? h('th', { class: 'ctr' }, 'Level') : null,
              !isVierordt ? h('th', { class: 'ctr' }, 'RT (mnt)') : null,
              h('th', { class: 'num' }, isVierordt ? `Abs λ1 (${vCfg.lambda1 || '243'})` : (isSum ? 'Total Area' : 'Area Standar')),
              isVierordt ? h('th', { class: 'num' }, `Abs λ2 (${vCfg.lambda2 || '222'})`) : null,
              isIs ? h('th', { class: 'num' }, 'Area IS') : null,
              isIs ? h('th', { class: 'num' }, 'Rasio') : null,
              !isVierordt ? h('th', { class: 'ctr' }, 'Tailing') : null,
              !isVierordt ? h('th', { class: 'ctr' }, 'Plates') : null,
              h('th', { class: 'ctr' }, 'Aksi')
            )),
            h('tbody', null, s.stdRows.map((r, i) => h('tr', null,
              h('td', { class: 'ctr' }, i + 1),
              h('td', { class: 'lft' }, h('input', { type: 'text', value: r.name || '', style: 'width:100%;min-width:160px', onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); rebuild(); } })),
              isCalib ? h('td', { class: 'ctr' }, h('span', { class: 'badge small' }, extractCalibLevelKey(r.name).label)) : null,
              !isVierordt ? h('td', { class: 'ctr' }, h('span', { class: 'small muted' }, isFinite(r.rt) ? fmt(r.rt, 3) : '–')) : null,
              h('td', { class: 'num' }, h('input', {
                type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px',
                value: isFinite(toNum(r.area)) ? String(r.area) : '',
                oninput: e => { updateRowEdit(r.rowKey, 'area', toNum(e.target.value)); }
              })),
              isVierordt ? h('td', { class: 'num' }, h('input', {
                type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px',
                value: isFinite(toNum(r.area2)) ? String(r.area2) : '',
                oninput: e => { updateRowEdit(r.rowKey, 'area2', toNum(e.target.value)); }
              })) : null,
              isIs ? h('td', { class: 'num' }, isFinite(r.isArea) ? fmt(r.isArea, 4) : '–') : null,
              isIs ? h('td', { class: 'num' }, isFinite(r.respVal) ? fmt(r.respVal, 4) : '–') : null,
              !isVierordt ? h('td', { class: 'ctr' }, isFinite(r.tail) ? fmt(r.tail, 2) : '–') : null,
              !isVierordt ? h('td', { class: 'ctr' }, isFinite(r.plates) ? fmt(r.plates, 0) : '–') : null,
              h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'btn small', title: 'Hapus / abaikan baris', onclick: () => removeRowByKey(r.rowKey) }, '✕'))
            )))
          )
        )
      )
    );
  });

  // Vessel & Timepoint Cards (matching BU/CU & Assay single-line mhead + clean alignment)
  (viewGroups || []).forEach(g => {
    const repTotal = (g.points || []).reduce((a, pt) => a + pt.reps.length, 0);
    box.append(
      h('div', { class: 'card review-card is-sample' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:8px' },
          h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center' },
            h('span', { class: 'badge test small' }, `*${g.name.toUpperCase()}`),
            h('input', {
              type: 'text',
              value: g.name,
              'aria-label': `Nama kelompok ${g.name}`,
              style: 'font-weight:700;font-size:12.5px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);width:200px',
              onchange: e => {
                const v = (e.target.value || '').trim();
                S.groupNameOverrides = S.groupNameOverrides || {};
                if (v) S.groupNameOverrides[g.id] = v;
                else delete S.groupNameOverrides[g.id];
                rebuild();
              }
            }),
            (viewStdSets && viewStdSets.length > 1) ? h('label', { class: 'row small muted', style: 'gap:4px;align-items:center;margin:0' },
              'Acuan:',
              h('select', {
                style: 'font-size:11.5px;padding:3px 6px;border-radius:6px;border:1px solid var(--line);background:var(--surface);max-width:210px',
                onchange: e => {
                  S.groupStdMap = S.groupStdMap || {};
                  S.groupStdMap[g.id] = e.target.value;
                  rebuild();
                }
              }, viewStdSets.map(st => h('option', { value: st.id, selected: g.stdId === st.id }, st.name)))
            ) : null,
            h('span', { class: 'small muted' }, `${g.points.length} titik waktu · ${repTotal} vessel`),
            ...pdfBtnsFor(g.sourceFiles || [g.file])
          )
        ),
        g.points.map(pt => h('div', { style: 'margin-bottom:10px' },
          g.points.length > 1 || pt.name !== 'Utama' ? h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:4px;padding:2px 2px 0' },
            h('strong', { style: 'font-size:12.5px' }, `${pt.name}${pt.phase === 'acid' ? ' (Acid)' : (pt.phase === 'buffer' ? ' (Buffer)' : '')}`),
            h('span', { class: 'small muted' }, `${pt.reps.length} vessel`)
          ) : null,
          h('div', { class: 'tblwrap', style: 'margin:0' },
            h('table', { class: 'tbl tbl-compact' },
              h('thead', null, h('tr', null,
                h('th', { class: 'ctr', style: 'width:68px' }, 'Vessel'),
                h('th', { class: 'lft' }, 'Nama di Instrumen'),
                !isVierordt ? h('th', { class: 'ctr', style: 'width:90px' }, 'RT (mnt)') : null,
                h('th', { class: 'num', style: 'width:130px' }, isVierordt ? `Abs λ1 (${vCfg.lambda1 || '243'})` : (isSum ? 'Total Area' : 'Area Sampel')),
                isVierordt ? h('th', { class: 'num', style: 'width:130px' }, `Abs λ2 (${vCfg.lambda2 || '222'})`) : null,
                isIs ? h('th', { class: 'num', style: 'width:110px' }, 'Area IS') : null,
                h('th', { class: 'lft', style: 'width:190px' }, 'Berkas Sumber'),
                h('th', { class: 'ctr', style: 'width:52px' }, 'Aksi')
              )),
              h('tbody', null, pt.reps.map((r, ri) => h('tr', null,
                h('td', { class: 'ctr' }, h('b', null, `V${r.repNo || ri + 1}`)),
                h('td', { class: 'lft' }, h('input', {
                  type: 'text', value: r.name || '', style: 'width:100%;min-width:170px',
                  onchange: e => { updateRowEdit(r.rowKey, 'name', e.target.value); rebuild(); }
                })),
                !isVierordt ? h('td', { class: 'ctr' }, h('span', { class: 'small muted' }, isFinite(r.rt) ? fmt(r.rt, 3) : '–')) : null,
                h('td', { class: 'num' }, h('input', {
                  type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px',
                  value: isFinite(toNum(r.area)) ? String(r.area) : '',
                  oninput: e => { updateRowEdit(r.rowKey, 'area', toNum(e.target.value)); }
                })),
                isVierordt ? h('td', { class: 'num' }, h('input', {
                  type: 'text', inputmode: 'decimal', class: 'num', style: 'width:110px',
                  value: isFinite(toNum(r.area2)) ? String(r.area2) : '',
                  oninput: e => { updateRowEdit(r.rowKey, 'area2', toNum(e.target.value)); }
                })) : null,
                isIs ? h('td', { class: 'num' }, isFinite(r.isArea) ? fmt(r.isArea, 4) : '–') : null,
                h('td', { class: 'lft' }, h('span', { class: 'small muted' }, r.file || 'Manual')),
                h('td', { class: 'ctr' }, h('button', { type: 'button', class: 'btn small', title: 'Hapus / abaikan baris', onclick: () => removeRowByKey(r.rowKey) }, '✕'))
              )))
            )
          )
        ))
      )
    );
  });

  if (model.unassigned && model.unassigned.length) {
    box.append(
      h('div', { class: 'card' },
        h('h3', { style: 'margin-top:0' }, `Baris Belum Terpetakan (${model.unassigned.length})`),
        h('div', { class: 'tblwrap' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Nama'), h('th', { class: 'num' }, 'Area'), h('th', { class: 'lft' }, 'Tetapkan'))),
            h('tbody', null, model.unassigned.map(r => h('tr', null,
              h('td', { class: 'lft' }, r.name),
              h('td', { class: 'num' }, fmt(r.area, 4)),
              h('td', { class: 'lft' },
                h('button', { type: 'button', class: 'btn small', onclick: () => { S.sessionAiNameMap[`${r.file}::${r.name}`] = { type: 'std', stdName: 'Standar Disolusi' }; rebuild(); } }, 'Standar'),
                ' ',
                h('button', { type: 'button', class: 'btn small', onclick: () => { S.sessionAiNameMap[`${r.file}::${r.name}`] = { type: 'sample', groupName: 'Disolusi', pointName: 'Utama', repNo: 1 }; rebuild(); } }, 'Vessel'),
                ' ',
                h('button', { type: 'button', class: 'btn small', onclick: () => { S.sessionAiNameMap[`${r.file}::${r.name}`] = { type: 'ignore' }; rebuild(); } }, 'Abaikan')
              )
            )))
          )
        )
      )
    );
  }
}

// ==================== STEP 3: METHOD DB ('Master Metode Disolusi' + CROSS-IMPORT UDT/ASSAY) ====================
function parseMethodDbValues(values) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const items = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] || [];
    const prod = String(r[0] || '').trim();
    const api = String(r[1] || '').trim();
    if (!prod && !api) continue;
    let erSpecs = [];
    let sstRules = null;
    let extra = {};
    try { if (r[18]) erSpecs = JSON.parse(r[18]); } catch {}
    try { if (r[27]) sstRules = JSON.parse(r[27]); } catch {}
    try { if (r[28]) extra = JSON.parse(r[28]); } catch {}
    items.push({
      rowIndex: i + 1,
      sourceTab: DISS_METHOD_DB_TAB,
      productName: prod,
      stdName: api,
      releaseType: String(r[2] || 'IR').trim() || 'IR',
      apparatus: String(r[3] || 'II (Dayung)').trim(),
      rpm: String(r[4] || '50').trim(),
      labelClaim: unquoteSheetExpr(r[5] || ''),
      volMedia: String(r[6] || '900').trim(),
      volSampling: String(r[7] || '10').trim(),
      replaceMode: String(r[8] || 'replace').trim(),
      fpSample: unquoteSheetExpr(r[9] || '1'),
      qLimit: String(r[10] || '80').trim(),
      samplingTimes: String(r[11] || '45').trim(),
      drAcidVol: String(r[13] || '750').trim(),
      drAcidMax: String(r[14] || '10').trim(),
      drBufferVol: String(r[15] || '1000').trim(),
      drBufferTime: String(r[16] || '45').trim(),
      drBufferQ: String(r[17] || '75').trim(),
      erSpecs: Array.isArray(erSpecs) && erSpecs.length ? erSpecs : createDefaultErSpecs(),
      instrument: String(r[19] || '').trim(),
      methodRef: String(r[20] || '').trim(),
      stdBasis: String(r[21] || 'as is basis').trim(),
      useMr: String(r[22] || '').toUpperCase() === 'YA',
      mrActive: String(r[23] || '').trim(),
      mrWs: String(r[24] || '').trim(),
      defaultDs: unquoteSheetExpr(r[25] || ''),
      critRsdMax: String(r[26] || '2.0').trim(),
      sstRules,
      extra,
      updatedBy: String(r[29] || '').trim(),
      updatedAt: String(r[30] || '').trim()
    });
  }
  return items;
}

function parseCrossUdtDbValues(values) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const items = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] || [];
    const prod = String(r[0] || '').trim();
    const api = String(r[1] || '').trim();
    if (!prod && !api) continue;
    let twoStage = null;
    try { if (r[16]) twoStage = JSON.parse(r[16]); } catch {}
    const vMedia = String(r[7] || '900').trim();
    const vRep = String(r[8] || '10').trim();
    const isTwoStage = Boolean(twoStage && twoStage.enabled);
    items.push({
      sourceTab: DISS_UDT_DB_TAB,
      productName: prod,
      stdName: api,
      apparatus: String(r[2] || 'II (Dayung)').trim(),
      rpm: String(r[3] || '50').trim(),
      instrument: String(r[4] || '').trim(),
      methodRef: String(r[5] || '').trim(),
      labelClaim: unquoteSheetExpr(r[6] || ''),
      volMedia: vMedia,
      volSampling: vRep,
      replaceMode: (toNum(vRep) > 0) ? 'replace' : 'none',
      fpSample: unquoteSheetExpr(r[9] || '1'),
      defaultDs: unquoteSheetExpr(r[10] || ''),
      useMr: /ya/i.test(String(r[11] || '')),
      mrWs: String(r[12] || '').trim(),      // Col M in UDT: BM2 (garam/hidrat)
      mrActive: String(r[13] || '').trim(),  // Col N in UDT: BM1 (zat aktif bebas)
      releaseType: isTwoStage ? (twoStage.method === 'B' ? 'DR_B' : 'DR_A') : 'IR',
      drAcidVol: isTwoStage && twoStage.acidVol ? String(twoStage.acidVol) : '750',
      drBufferVol: isTwoStage && twoStage.bufVol ? String(twoStage.bufVol) : '1000',
      qLimit: '80',
      updatedBy: String(r[18] || '').trim()
    });
  }
  return items;
}

function parseCrossAssayDbValues(values) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const items = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] || [];
    const prod = String(r[0] || '').trim();
    const api = String(r[1] || '').trim();
    if (!prod && !api) continue;
    let sstRules = null;
    try { if (r[29]) sstRules = JSON.parse(r[29]); } catch {}
    items.push({
      sourceTab: DISS_ASSAY_DB_TAB,
      productName: prod,
      stdName: api,
      methodRef: String(r[3] || '').trim(),
      stdBasis: String(r[6] || 'as is basis').trim(),
      useMr: String(r[7] || '').toUpperCase() === 'YA',
      mrActive: String(r[8] || '').trim(),
      mrWs: String(r[9] || '').trim(),
      labelClaim: unquoteSheetExpr(r[11] || ''),
      defaultDs: unquoteSheetExpr(r[12] || ''),
      critRsdMax: String(r[16] || '2.0').trim(),
      sstRules,
      updatedBy: String(r[27] || '').trim()
    });
  }
  return items;
}

function buildMethodDbRowFromState() {
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const extra = {
    quantMode: p.quantMode,
    peakMode: p.peakMode,
    sampleManufacturer: p.sampleManufacturer || '',
    projectName: p.projectName || '',
    analytes: p.analytes || [],
    calib: p.calib || createDefaultCalibConfig(),
    evalTime: diss.evalTime || '',
    drAcidTime: diss.drAcidTime || '120',
    stageOverride: diss.stageOverride || 'auto'
  };
  return [
    p.sampleName || '',
    p.stdName || '',
    diss.releaseType || 'IR',
    diss.apparatus || 'II (Dayung)',
    diss.rpm || '50',
    p.labelClaim || '',
    diss.volMedia || '900',
    diss.volSampling || '10',
    diss.replaceMode || 'replace',
    diss.fpSample || '1',
    diss.qLimit || '80',
    diss.samplingTimes || '45',
    diss.releaseType === 'DR_B' ? 'B' : (diss.releaseType === 'DR_A' ? 'A' : ''),
    diss.drAcidVol || '750',
    diss.drAcidMax || '10',
    diss.drBufferVol || '1000',
    diss.drBufferTime || '45',
    diss.drBufferQ || '75',
    JSON.stringify(diss.erSpecs || []),
    'HPLC',
    p.methodRef || '',
    p.stdBasis || 'as is basis',
    p.useMr ? 'YA' : 'TIDAK',
    p.mrActive || '',
    p.mrWs || '',
    p.defaultDs || '',
    p.critRsdMax || '2.0',
    JSON.stringify(p.sstRules || []),
    JSON.stringify(extra),
    p.scientist || 'AD Analyst',
    nowStr
  ];
}

async function ensureMethodDbTab(spreadsheetId) {
  const sp = await call(SHEETS, 'get_spreadsheet', {
    spreadsheetId,
    fields: ['properties.title', 'sheets.properties(sheetId,title)']
  });
  const sheets = sp.sheets || [];
  let target = sheets.find(s => s.properties.title.trim().toLowerCase() === DISS_METHOD_DB_TAB.toLowerCase());
  if (!target) {
    const addRes = await call(SHEETS, 'update_spreadsheet', {
      spreadsheetId,
      requests: [{ addSheet: { properties: { title: DISS_METHOD_DB_TAB } } }]
    });
    const newId = addRes?.replies?.[0]?.addSheet?.properties?.sheetId;
    target = { properties: { sheetId: newId, title: DISS_METHOD_DB_TAB } };
    await call(SHEETS, 'batch_update_values', {
      spreadsheetId,
      data: [{ range: `${quoteTab(DISS_METHOD_DB_TAB)}!A1:AE1`, values: [DISS_METHOD_HEADERS] }]
    });
  }
  return target.properties.title;
}

async function createMethodDbSheet() {
  if (METHOD_DB.busy) return;
  METHOD_DB.busy = true;
  METHOD_DB.notice = 'Membuat Database Metode Disolusi…';
  renderParams();
  try {
    const existingId = getMethodDbId();
    if (existingId) {
      await ensureMethodDbTab(existingId);
      METHOD_DB.notice = `Tab "${DISS_METHOD_DB_TAB}" siap digunakan pada spreadsheet terhubung.`;
      await loadMethodDb(true);
      return;
    }
    const folderId = S.outputFolderId || CONFIG.outputFolder;
    const cp = await call(DRIVE, 'copy_file', {
      fileId: CONFIG.masterTemplate,
      title: METHOD_DB_TITLE,
      parentId: folderId
    });
    const newId = cp.id;
    markCreated(newId);
    const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId: newId, fields: ['sheets.properties(sheetId,title)'] });
    const sheets = sp.sheets || [];
    const reqs = [{ addSheet: { properties: { title: DISS_METHOD_DB_TAB } } }];
    sheets.forEach(s => reqs.push({ deleteSheet: { sheetId: s.properties.sheetId } }));
    await call(SHEETS, 'update_spreadsheet', { spreadsheetId: newId, requests: reqs });
    await call(SHEETS, 'batch_update_values', {
      spreadsheetId: newId,
      data: [{ range: `${quoteTab(DISS_METHOD_DB_TAB)}!A1:AE1`, values: [DISS_METHOD_HEADERS] }]
    });
    setMethodDbId(newId);
    METHOD_DB.notice = 'Database Metode Disolusi baru berhasil dibuat.';
    await loadMethodDb(true);
  } catch (err) {
    METHOD_DB.error = err?.message || String(err);
    METHOD_DB.notice = '';
  } finally {
    METHOD_DB.busy = false;
    renderParams();
  }
}

async function loadMethodDb(force = false) {
  const id = getMethodDbId();
  if (!id) {
    METHOD_DB.status = 'idle';
    METHOD_DB.items = [];
    renderParams();
    return METHOD_DB;
  }
  if (!force && METHOD_DB.status === 'ready' && METHOD_DB.forId === id) return METHOD_DB;
  METHOD_DB.status = 'loading';
  METHOD_DB.error = '';
  METHOD_DB.forId = id;
  renderParams();
  try {
    const tabTitle = await ensureMethodDbTab(id);
    const valRes = await call(SHEETS, 'get_values', {
      spreadsheetId: id,
      range: `${quoteTab(tabTitle)}!A1:AE300`
    });
    const items = parseMethodDbValues(valRes?.values || []);
    Object.assign(METHOD_DB, { status: 'ready', items, error: '', tab: tabTitle });
  } catch (err) {
    Object.assign(METHOD_DB, { status: 'error', error: err?.message || String(err) });
  }
  renderParams();
  return METHOD_DB;
}

async function loadCrossImportDb(force = false) {
  const id = getMethodDbId();
  if (!id) {
    CROSS_DB_CACHE.status = 'error';
    CROSS_DB_CACHE.error = 'ID Database Metode belum dihubungkan.';
    renderParams();
    return;
  }
  if (!force && CROSS_DB_CACHE.status === 'ready' && (CROSS_DB_CACHE.udt.length || CROSS_DB_CACHE.assay.length)) return;
  CROSS_DB_CACHE.status = 'loading';
  CROSS_DB_CACHE.error = '';
  renderParams();
  try {
    const sp = await call(SHEETS, 'get_spreadsheet', { spreadsheetId: id, fields: ['sheets.properties(title)'] });
    const titles = (sp.sheets || []).map(s => s.properties.title);
    const udtTab = titles.find(t => t.trim().toLowerCase() === DISS_UDT_DB_TAB.toLowerCase());
    const assayTab = titles.find(t => t.trim().toLowerCase() === DISS_ASSAY_DB_TAB.toLowerCase());
    let udtItems = [], assayItems = [];
    if (udtTab) {
      const ur = await call(SHEETS, 'get_values', { spreadsheetId: id, range: `${quoteTab(udtTab)}!A1:T250` });
      udtItems = parseCrossUdtDbValues(ur?.values || []);
    }
    if (assayTab) {
      const ar = await call(SHEETS, 'get_values', { spreadsheetId: id, range: `${quoteTab(assayTab)}!A1:AF250` });
      assayItems = parseCrossAssayDbValues(ar?.values || []);
    }
    Object.assign(CROSS_DB_CACHE, { status: 'ready', udt: udtItems, assay: assayItems, error: '' });
  } catch (err) {
    Object.assign(CROSS_DB_CACHE, { status: 'error', error: err?.message || String(err) });
  }
  renderParams();
}

function searchMethodDb(q) {
  const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const items = METHOD_DB.items || [];
  if (!terms.length) return items.slice(0, 40);
  return items.filter(it => `${it.productName} ${it.stdName} ${it.releaseType} ${it.methodRef}`.toLowerCase().includes(terms[0])
    && terms.every(t => `${it.productName} ${it.stdName} ${it.releaseType} ${it.methodRef}`.toLowerCase().includes(t))).slice(0, 40);
}

function applyMethodDbItem(it) {
  if (!it) return;
  const p = S.params;
  const diss = ensureDissCfg(p);
  if (it.productName) p.sampleName = it.productName;
  if (it.stdName) p.stdName = it.stdName;
  if (it.labelClaim) p.labelClaim = it.labelClaim;
  if (it.methodRef) p.methodRef = it.methodRef;
  if (it.stdBasis) p.stdBasis = it.stdBasis;
  p.useMr = Boolean(it.useMr);
  if (it.mrActive !== undefined) p.mrActive = it.mrActive || p.mrActive;
  if (it.mrWs !== undefined) p.mrWs = it.mrWs || p.mrWs;
  if (it.defaultDs) p.defaultDs = it.defaultDs;
  if (it.critRsdMax) p.critRsdMax = it.critRsdMax;
  if (Array.isArray(it.sstRules) && it.sstRules.length) p.sstRules = it.sstRules.map(r => ({ ...r }));

  if (it.releaseType) diss.releaseType = it.releaseType;
  if (it.apparatus) diss.apparatus = it.apparatus;
  if (it.rpm) diss.rpm = it.rpm;
  if (it.volMedia) diss.volMedia = it.volMedia;
  if (it.volSampling) diss.volSampling = it.volSampling;
  if (it.replaceMode) diss.replaceMode = it.replaceMode;
  if (it.fpSample) diss.fpSample = it.fpSample;
  if (it.qLimit) diss.qLimit = it.qLimit;
  if (it.samplingTimes) diss.samplingTimes = it.samplingTimes;
  if (it.drAcidVol) diss.drAcidVol = it.drAcidVol;
  if (it.drAcidMax) diss.drAcidMax = it.drAcidMax;
  if (it.drBufferVol) diss.drBufferVol = it.drBufferVol;
  if (it.drBufferTime) diss.drBufferTime = it.drBufferTime;
  if (it.drBufferQ) diss.drBufferQ = it.drBufferQ;
  if (Array.isArray(it.erSpecs) && it.erSpecs.length) diss.erSpecs = it.erSpecs.map(x => ({ ...x }));

  if (it.extra) {
    if (it.extra.quantMode) p.quantMode = it.extra.quantMode;
    if (it.extra.peakMode) p.peakMode = it.extra.peakMode;
    if (it.extra.sampleManufacturer) p.sampleManufacturer = it.extra.sampleManufacturer;
    if (it.extra.projectName) p.projectName = it.extra.projectName;
    if (Array.isArray(it.extra.analytes) && it.extra.analytes.length) p.analytes = it.extra.analytes;
    if (it.extra.calib) p.calib = it.extra.calib;
    if (it.extra.evalTime) diss.evalTime = it.extra.evalTime;
  }

  p._methodDbMeta = { productName: it.productName, stdName: it.stdName, sourceTab: it.sourceTab || DISS_METHOD_DB_TAB };
  METHOD_DB.notice = `Metode "${it.productName}" dari [${it.sourceTab || DISS_METHOD_DB_TAB}] berhasil diterapkan.`;
  S._crossImportOpen = false;
  rebuild();
}

async function saveCurrentMethodToDb() {
  const id = getMethodDbId();
  if (!id) {
    await askNotice('Hubungkan ID Spreadsheet Database Metode Produk terlebih dahulu (klik tombol "+ Buat Database Baru" atau tempel URL Spreadsheet).');
    return;
  }
  const p = S.params;
  if (!String(p.sampleName || '').trim()) {
    await askNotice('Isi Nama Produk / Sampel terlebih dahulu sebelum menyimpan metode disolusi.');
    return;
  }
  METHOD_DB.busy = true;
  METHOD_DB.notice = 'Menyimpan metode ke Master Metode Disolusi…';
  renderParams();
  try {
    const tabTitle = await ensureMethodDbTab(id);
    const rowValues = buildMethodDbRowFromState();
    const match = (METHOD_DB.items || []).find(it =>
      it.productName.toLowerCase() === String(p.sampleName || '').trim().toLowerCase()
      && it.stdName.toLowerCase() === String(p.stdName || '').trim().toLowerCase()
    );
    const targetRow = match ? match.rowIndex : ((METHOD_DB.items || []).length + 2);
    await call(SHEETS, 'batch_update_values', {
      spreadsheetId: id,
      data: [{ range: `${quoteTab(tabTitle)}!A${targetRow}:AE${targetRow}`, values: [rowValues] }]
    });
    METHOD_DB.notice = `Metode "${p.sampleName}" tersimpan pada baris ${targetRow} tab "${tabTitle}".`;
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
  const hits = searchMethodDb(S._methodDbQuery || '');
  const crossItems = [...(CROSS_DB_CACHE.udt || []), ...(CROSS_DB_CACHE.assay || [])];
  const statusTxt = METHOD_DB.busy ? 'Menyimpan…'
    : (METHOD_DB.status === 'loading' ? 'Memuat…'
      : (METHOD_DB.status === 'ready' ? `${METHOD_DB.items.length} metode`
        : (id ? 'Terhubung' : 'Belum terhubung')));

  const listBox = h('div');
  if (METHOD_DB.status === 'ready' && (S._methodDbQuery || '').trim()) {
    if (!hits.length) {
      listBox.append(h('div', { class: 'small muted', style: 'margin-top:6px' }, 'Tidak ada metode disolusi yang cocok.'));
    } else {
      listBox.append(h('div', { class: 'stddb-list', style: 'margin-top:6px' },
        h('table', null,
          h('thead', null, h('tr', null,
            h('th', null, 'Nama Produk'), h('th', null, 'Zat Aktif'), h('th', null, 'Tipe'),
            h('th', null, 'L (mg)'), h('th', null, 'Vm / Vs'), h('th', null, 'Q (%)')
          )),
          h('tbody', null, hits.slice(0, 15).map(it => h('tr', {
            class: 'pick', title: 'Klik untuk auto-fill parameter metode',
            onclick: () => applyMethodDbItem(it)
          },
            h('td', null, h('b', null, it.productName)),
            h('td', null, it.stdName || '–'),
            h('td', null, it.releaseType || 'IR'),
            h('td', null, it.labelClaim || '–'),
            h('td', null, `${it.volMedia || '–'} / ${it.volSampling || '–'}`),
            h('td', null, it.qLimit || '–')
          )))
        )
      ));
    }
  }

  let settingsEl = null;
  if (S._methodDbSettingsOpen) {
    const linkInp = h('input', {
      id: 'inpMethodDbLink',
      type: 'text',
      value: id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : '',
      placeholder: 'Tempel URL / ID Spreadsheet Database Master Metode Disolusi…',
      style: 'font-family:monospace;font-size:11.5px;flex:1;min-width:220px'
    });
    settingsEl = h('div', { style: 'margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)' },
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;align-items:center' },
        linkInp,
        h('button', {
          type: 'button', class: 'btn small primary',
          onclick: () => {
            const raw = (linkInp.value || '').trim();
            const m = raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
            const nid = m ? m[1] : raw;
            if (!nid) return;
            try { setMethodDbId(nid); loadMethodDb(true); } catch (e) { METHOD_DB.error = e.message; renderParams(); }
          }
        }, 'Hubungkan DB'),
        !id ? h('button', { type: 'button', class: 'btn small', disabled: METHOD_DB.busy, onclick: () => createMethodDbSheet() }, '+ Buat DB Metode') : null,
        id ? h('button', { type: 'button', class: 'btn small', disabled: METHOD_DB.busy, onclick: () => saveCurrentMethodToDb() }, 'Simpan ke DB Disolusi') : null,
        id ? h('a', { href: `https://docs.google.com/spreadsheets/d/${id}/edit`, target: '_blank', rel: 'noopener', class: 'link small' }, 'Sheet ↗') : null,
        id ? h('button', { type: 'button', class: 'link small', onclick: () => { setMethodDbId(''); renderParams(); } }, 'Putus Link') : null
      )
    );
  }

  return h('div', { class: 'card p3-method-bar', style: 'padding:9px 14px;margin-bottom:10px' },
    h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between' },
      h('div', { class: 'row', style: 'gap:8px;flex:1;min-width:240px;align-items:center' },
        h('span', { class: 'sec-chip uks', style: 'font-size:10px' }, 'METODE'),
        h('input', {
          type: 'text',
          placeholder: id ? 'Auto-fill produk tersimpan (Master Metode Disolusi)…' : 'Hubungkan Database Metode di tombol ⚙ atau tarik dari UDT / Assay…',
          value: S._methodDbQuery || '',
          style: 'flex:1;min-width:190px;padding:5px 9px;font-size:12.5px',
          onfocus: () => { if (id && METHOD_DB.status === 'idle') loadMethodDb(false); },
          oninput: e => { S._methodDbQuery = e.target.value; renderParams(); }
        })
      ),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;align-items:center' },
        h('span', { class: 'small muted' }, statusTxt),
        h('div', { class: 'diss-cross-wrap' },
          h('button', {
            type: 'button', class: 'btn small',
            onclick: () => {
              S._crossImportOpen = !S._crossImportOpen;
              if (S._crossImportOpen && id) loadCrossImportDb(false);
              else renderParams();
            }
          }, 'Tarik UDT / Assay ▾'),
          S._crossImportOpen ? h('div', { class: 'diss-cross-menu', onclick: e => e.stopPropagation() },
            !id ? h('div', { class: 'small muted', style: 'padding:6px' }, 'Hubungkan ID Database Metode terlebih dahulu (ikon ⚙).')
              : (CROSS_DB_CACHE.status === 'loading' ? h('div', { class: 'small muted', style: 'padding:8px' }, 'Memuat UDT & Assay…')
                : (CROSS_DB_CACHE.error ? h('div', { class: 'small', style: 'color:var(--err);padding:6px' }, CROSS_DB_CACHE.error)
                  : (!crossItems.length ? h('div', { class: 'small muted', style: 'padding:8px' }, 'Tidak ada entri di tab Master Metode UDT / Assay.')
                    : crossItems.map(ci => h('button', {
                      type: 'button', class: 'diss-cross-item',
                      onclick: () => applyMethodDbItem(ci)
                    },
                      h('div', { style: 'display:flex;justify-content:space-between;gap:6px' },
                        h('b', { style: 'font-size:12px' }, ci.productName),
                        h('span', { class: 'badge small ' + (ci.sourceTab === DISS_UDT_DB_TAB ? 'test' : 'info') }, ci.sourceTab === DISS_UDT_DB_TAB ? 'UDT' : 'Assay')
                      ),
                      h('span', { class: 'small muted' }, `${ci.stdName}${ci.volMedia ? ' · ' + ci.volMedia + ' mL' : ''}${ci.labelClaim ? ' · L=' + ci.labelClaim + ' mg' : ''}`)
                    ))
                  )
                )
              )
          ) : null
        ),
        id ? h('button', { type: 'button', class: 'btn small', title: 'Muat ulang Database Metode', onclick: () => loadMethodDb(true) }, '↻') : null,
        h('button', { type: 'button', class: 'btn small', title: 'Pengaturan Database Metode', onclick: () => { S._methodDbSettingsOpen = !S._methodDbSettingsOpen; renderParams(); } }, '⚙')
      )
    ),
    settingsEl,
    listBox,
    METHOD_DB.notice ? h('div', { class: 'banner ok', style: 'margin-top:8px;padding:6px 10px;font-size:12px' }, METHOD_DB.notice) : null,
    METHOD_DB.error ? h('div', { class: 'banner err', style: 'margin-top:8px;padding:6px 10px;font-size:12px' }, METHOD_DB.error) : null
  );
}

// ==================== STEP 3: PARAMETER DISOLUSI ====================
async function resetAllParams() {
  const ok = await askConfirm('Kosongkan seluruh isian parameter Disolusi dan mulai baru?', { title: 'Kosongkan Semua Isian', confirmLabel: 'Kosongkan', danger: true });
  if (!ok) return;
  const fresh = createBlankParams();
  S.params = fresh;
  S.stdParams = {};
  S.pointParams = {};
  S.repWeights = {};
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
  const ta = h('textarea', { rows: '8', placeholder: 'Tempel daftar bobot atau Du/area per baris dari Excel…' });
  const overlay = h('div', {
    role: 'dialog', 'aria-modal': 'true',
    style: 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:16px',
    onclick: () => overlay.remove()
  });
  overlay.append(
    h('div', { class: 'card', style: 'max-width:460px;width:100%;padding:18px', onclick: e => e.stopPropagation() },
      h('h3', { style: 'margin-top:0' }, 'Tempel Ws Standar / Du per Titik'),
      h('p', { class: 'small muted' }, 'Satu angka per baris untuk mengisi Du titik waktu secara berurutan.'),
      ta,
      h('div', { class: 'row', style: 'justify-content:flex-end;gap:8px;margin-top:10px' },
        h('button', { type: 'button', class: 'btn', onclick: () => overlay.remove() }, 'Batal'),
        h('button', {
          type: 'button', class: 'btn primary',
          onclick: () => {
            const vals = (ta.value || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            const pts = (S.model?.groups || []).flatMap(g => g.points);
            pts.forEach((pt, i) => {
              if (vals[i] !== undefined) {
                S.pointParams[pt.id] = S.pointParams[pt.id] || {};
                S.pointParams[pt.id].du = vals[i];
              }
            });
            overlay.remove();
            renderParams();
          }
        }, 'Terapkan')
      )
    )
  );
  document.body.append(overlay);
}

function renderParams() {
  const box = $('#p3body');
  if (!box) return;
  box.innerHTML = '';
  if (!S.model) S.model = buildAssayModel();
  const model = S.model;
  const p = S.params || (S.params = createBlankParams());
  const diss = ensureDissCfg(p);

  const isFdc = Boolean(model.isFdc && Array.isArray(p.analytes) && p.analytes.length >= 2);
  const activeIdx = isFdc ? Math.min(S._activeAnalyteIdx || 0, p.analytes.length - 1) : 0;
  const tgt = isFdc ? p.analytes[activeIdx] : p;

  const missingStd = !String(p.sampleName || '').trim() || !isFinite(toNum(tgt.stdPotency));
  const missingMedia = !isFinite(toNum(diss.volMedia)) || !isFinite(toNum(tgt.labelClaim || p.labelClaim));
  const missingWsDs = p.quantMode === 'external_std' && !(model.stdSets || []).some(s => isFinite(toNum(getStdParamObj(s.id).ws)) && isFinite(toNum(getStdParamObj(s.id).ds || tgt.ds || p.defaultDs)));
  const allPts = (model.groups || []).flatMap(g => g.points.map(pt => ({ gName: g.name, pt })));

  // Kartu 0: Compact 1-line METODE toolbar
  box.append(buildMethodDbCard());

  // Strip Fokus Interaktif 4 Chip + status kanan (matching BU/CU & Assay)
  const scrollToSec = id => (typeof document !== 'undefined' && document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  const sstCntNow = (p.sstRules || []).length;
  const qBadgeTxt = diss.releaseType === 'ER'
    ? `4. ER ${(diss.erSpecs || []).length} titik · ${sstCntNow} SST`
    : ((diss.releaseType === 'DR_A' || diss.releaseType === 'DR_B')
      ? `4. Acid≤${diss.drAcidMax || '10'}% · Buf Q=${diss.drBufferQ || '75'}% · ${sstCntNow} SST`
      : `4. Q=${(isFdc ? tgt.qLimit : diss.qLimit) || '80'}% · ${sstCntNow} SST`);
  const idOk = !missingStd;
  const calcOk = !missingMedia && !missingWsDs;

  box.append(h('div', { class: 'p3-status-strip' },
    h('div', { class: 'p3-status-items' },
      h('button', { type: 'button', class: 'p3-focus-chip ' + (idOk ? 'is-ok' : 'is-warn'), onclick: () => scrollToSec('p3Sec1') }, (idOk ? '✓ ' : '') + '1. Identitas & P%'),
      h('button', { type: 'button', class: 'p3-focus-chip ' + (calcOk ? 'is-ok' : 'is-warn'), onclick: () => scrollToSec('p3Sec2') }, (calcOk ? '✓ ' : '') + `2. ${diss.releaseType} · Vm/Ws`),
      h('button', { type: 'button', class: 'p3-focus-chip is-ok', onclick: () => scrollToSec('p3Sec3') }, `✓ 3. Titik Waktu (${allPts.length})`),
      h('button', { type: 'button', class: 'p3-focus-chip', onclick: () => scrollToSec('p3Sec4') }, qBadgeTxt)
    ),
    h('span', { class: 'badge small ' + (idOk && calcOk ? 'ok' : 'warn') }, idOk && calcOk ? '✓ Siap ke Langkah 4' : 'Lengkapi Kolom')
  ));

  // ==================== KARTU 1: IDENTITAS & STANDAR (2 KOLOM ALA BU/CU & ASSAY) ====================
  const analyteSubtabs = isFdc ? h('div', { class: 'subtab-bar', style: 'margin-bottom:8px' },
    p.analytes.map((a, idx) => h('button', {
      type: 'button', class: 'subtab-pill' + (activeIdx === idx ? ' active' : ''),
      onclick: () => { S._activeAnalyteIdx = idx; renderParams(); }
    }, `${a.name || `Komponen ${idx + 1}`}${a.stdPotency ? ` (${a.stdPotency}%)` : ''}`))
  ) : null;

  const stdBox = h('div', { style: 'padding:10px 12px;border:1px solid var(--ref-line,var(--line));border-radius:10px;background:var(--surface)' },
    h('div', { style: 'font-size:12px;font-weight:700;margin-bottom:6px;color:var(--fg)' }, 'Standar · RS / WS'),
    buildStdDbPicker(),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px' },
      h('label', { class: 'f' }, 'Nama Standar (API)',
        h('input', { type: 'text', placeholder: 'Nama zat aktif', value: tgt.stdName || '', oninput: e => { tgt.stdName = e.target.value; if (tgt === p) p.stdName = e.target.value; } })
      ),
      h('label', { class: 'f' }, 'No. LSA / Lot',
        h('input', { type: 'text', placeholder: 'Misal: LSA-25-001', value: tgt.stdLsa || '', oninput: e => { tgt.stdLsa = e.target.value; } })
      ),
      h('label', { class: 'f' }, 'Potensi P (%) *',
        h('input', { type: 'text', inputmode: 'decimal', class: (!isFinite(toNum(tgt.stdPotency)) ? 'miss' : ''), placeholder: '99.8', value: tgt.stdPotency || '', oninput: e => { tgt.stdPotency = e.target.value; } })
      )
    ),
    tgt.stdBasis === 'anhydrous basis' ? h('div', { class: 'grid', style: 'grid-template-columns:1fr 1fr;gap:8px;margin-top:8px' },
      h('label', { class: 'f' }, 'Basis Potensi',
        h('select', { onchange: e => { tgt.stdBasis = e.target.value; renderParams(); } },
          h('option', { value: 'as is basis', selected: false }, 'as is basis'),
          h('option', { value: 'anhydrous basis', selected: true }, 'anhydrous basis (koreksi KA)')
        )
      ),
      h('label', { class: 'f' }, 'Kadar Air Standar (%)',
        h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Misal: 0.5', value: tgt.stdWaterContent || '', oninput: e => { tgt.stdWaterContent = e.target.value; } })
      )
    ) : null,
    h('div', { style: 'margin-top:9px;padding-top:8px;border-top:1px dashed var(--ref-line,var(--line))' },
      h('div', { class: 'row', style: 'justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' },
        h('label', { class: 'checkline', style: 'font-weight:600' },
          h('input', { type: 'checkbox', checked: Boolean(tgt.useMr), onchange: e => { tgt.useMr = e.target.checked; renderParams(); } }),
          h('span', null, 'Koreksi Bobot Molekul (BM1 / BM2)')
        ),
        h('button', {
          type: 'button', class: 'btn small', disabled: S._bmAiBusy,
          onclick: () => autoFillBmFromPubChem(tgt)
        }, S._bmAiBusy ? 'Mencari BM1 & BM2…' : '✨ Auto BM1 & BM2 (PubChem)')
      ),
      tgt.useMr ? h('div', { class: 'grid', style: 'grid-template-columns:1fr 1fr;gap:8px;margin-top:8px' },
        h('label', { class: 'f' }, 'BM1 (Bentuk Aktif / Klaim)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Misal: 408.88', value: tgt.mrActive || '', oninput: e => { tgt.mrActive = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'BM2 (Standar Garam / Hidrat)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Misal: 567.05', value: tgt.mrWs || '', oninput: e => { tgt.mrWs = e.target.value; } })
        )
      ) : null,
      S._bmAiStatus && S._bmAiStatus.msg ? h('div', { class: 'small muted', style: 'margin-top:4px' }, S._bmAiStatus.msg) : null
    )
  );

  const sampleBox = h('div', { style: 'padding:10px 12px;border:1px solid var(--smp-line,var(--line));border-radius:10px;background:var(--surface)' },
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px' },
      h('span', { style: 'font-size:12px;font-weight:700;color:var(--fg)' }, 'Sampel & Analisa'),
      p.sampleBatch ? h('span', { class: 'badge small info' }, p.sampleBatch) : null
    ),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' },
      h('label', { class: 'f' }, 'Nama Produk *',
        h('input', { type: 'text', class: (!String(p.sampleName || '').trim() ? 'miss' : ''), placeholder: 'Nama produk / sediaan', value: p.sampleName || '', oninput: e => { p.sampleName = e.target.value; } })
      ),
      h('label', { class: 'f' }, 'Nomor Batch',
        h('input', { type: 'text', placeholder: 'Misal: B26001', value: p.sampleBatch || '', oninput: e => { p.sampleBatch = e.target.value; } })
      ),
      h('label', { class: 'f' }, 'Tanggal Analisa',
        h('input', { type: 'text', placeholder: '18 Desember 2026', value: p.analysisDate || '', oninput: e => { p.analysisDate = e.target.value; } })
      )
    ),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px' },
      h('label', { class: 'f' }, 'Scientist AD',
        h('input', { type: 'text', placeholder: 'Nama Scientist AD', value: p.scientist || '', oninput: e => { p.scientist = e.target.value; } })
      )
    )
  );

  const card1 = h('div', { id: 'p3Sec1', class: 'card review-card is-std p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'p3-step-num' }, '1'),
        h('h2', { style: 'margin:0' }, 'Identitas & Standar')
      ),
      h('div', { class: 'row', style: 'gap:6px' },
        h('span', { class: 'badge small ' + (idOk ? 'ok' : 'warn') }, idOk ? '✓ Lengkap' : 'Lengkapi Nama / P%'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { S._idCollapsed = !S._idCollapsed; renderParams(); } }, S._idCollapsed ? 'Buka ▾' : 'Lipat ▲')
      )
    ),
    !S._idCollapsed ? h('div', null,
      analyteSubtabs,
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px' }, stdBox, sampleBox),
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)' },
        h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
          h('span', { class: 'badge small' }, 'HPLC'),
          h('button', {
            type: 'button', class: 'badge small', style: 'cursor:pointer;border:1px solid var(--line)',
            onclick: () => { tgt.stdBasis = (tgt.stdBasis === 'anhydrous basis') ? 'as is basis' : 'anhydrous basis'; renderParams(); }
          }, (tgt.stdBasis || 'as is basis'))
        ),
        h('button', { type: 'button', class: 'btn small', onclick: () => { S._detailReportOpen = !S._detailReportOpen; renderParams(); } }, S._detailReportOpen ? '− Tutup Detail Laporan ▲' : '+ Detail Laporan (ED, Mfg, Manufacturer, Basis) ▼')
      ),
      S._detailReportOpen ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)' },
        h('label', { class: 'f' }, 'Basis Potensi',
          h('select', { onchange: e => { tgt.stdBasis = e.target.value; renderParams(); } },
            h('option', { value: 'as is basis', selected: (tgt.stdBasis || 'as is basis') === 'as is basis' }, 'as is basis'),
            h('option', { value: 'anhydrous basis', selected: tgt.stdBasis === 'anhydrous basis' }, 'anhydrous basis (koreksi KA)')
          )
        ),
        h('label', { class: 'f' }, 'ED Standar', h('input', { type: 'text', placeholder: 'Misal: Des 2027', value: tgt.stdEd || '', oninput: e => { tgt.stdEd = e.target.value; } })),
        h('label', { class: 'f' }, 'Manufacturer Standar', h('input', { type: 'text', placeholder: 'Misal: USP / BP / Pharos', value: tgt.stdManufacturer || '', oninput: e => { tgt.stdManufacturer = e.target.value; } })),
        h('label', { class: 'f' }, 'Tgl Produksi (Mfg Date)', h('input', { type: 'text', placeholder: 'Misal: Jan 2026', value: p.sampleMfgDate || '', oninput: e => { p.sampleMfgDate = e.target.value; } })),
        h('label', { class: 'f' }, 'ED Sampel', h('input', { type: 'text', placeholder: 'Misal: Jan 2028', value: p.sampleEd || '', oninput: e => { p.sampleEd = e.target.value; } })),
        h('label', { class: 'f' }, 'Manufacturer Sampel', h('input', { type: 'text', placeholder: 'PT Pharos Indonesia', value: p.sampleManufacturer || '', oninput: e => { p.sampleManufacturer = e.target.value; } })),
        h('label', { class: 'f' }, 'Nama Proyek', h('input', { type: 'text', placeholder: 'Opsional', value: p.projectName || '', oninput: e => { p.projectName = e.target.value; } })),
        h('label', { class: 'f' }, 'Referensi Metode', h('input', { type: 'text', placeholder: 'USP / Monograph', value: p.methodRef || '', oninput: e => { p.methodRef = e.target.value; } }))
      ) : null
    ) : h('div', { class: 'small muted' }, `${p.sampleName || 'Produk belum diisi'} · Batch ${p.sampleBatch || '–'} · Standar ${tgt.stdName || '–'} (${tgt.stdPotency || '–'}%)`)
  );
  box.append(card1);

  // ==================== KARTU 2: PARAMETER HITUNG & STANDAR (2 KOLOM ALA BU/CU) ====================
  const vmNum = toNum(diss.volMedia) || 900;
  const fpParsed = parseDilutionExpr(tgt.fpSample || diss.fpSample || '1');
  const duAutoVal = vmNum * (fpParsed.valid ? fpParsed.value : 1);

  const leftCalcCol = h('div', { style: 'display:flex;flex-direction:column;gap:10px' },
    h('div', null,
      h('div', { style: 'font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:4px' }, 'Tipe Pelepasan (USP <711>)'),
      h('div', { class: 'diss-seg', style: 'width:100%' },
        [
          { id: 'IR', label: 'IR (S1–S3)' },
          { id: 'DR_A', label: 'DR Method A' },
          { id: 'DR_B', label: 'DR Method B' },
          { id: 'ER', label: 'ER (L1–L3)' }
        ].map(o => h('button', {
          type: 'button', style: 'flex:1',
          class: diss.releaseType === o.id ? 'on' : '',
          onclick: () => { diss.releaseType = o.id; renderParams(); }
        }, o.label))
      )
    ),
    h('div', null,
      h('div', { style: 'font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:4px' }, 'Metode Kuantifikasi Instrumen'),
      h('div', { class: 'diss-seg', style: 'width:100%' },
        [
          { id: 'external_std', label: '1-Titik Eksternal' },
          { id: 'calib_linear', label: 'Kurva Kalibrasi' },
          { id: 'vierordt', label: 'UV-Vis 2λ' }
        ].map(o => h('button', {
          type: 'button', style: 'flex:1',
          class: p.quantMode === o.id ? 'on' : '',
          onclick: () => { p.quantMode = o.id; rebuild(); }
        }, o.label))
      )
    ),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' },
      h('label', { class: 'f' }, 'Klaim Label L (mg/unit) *',
        h('input', { type: 'text', inputmode: 'decimal', placeholder: '500', value: (isFdc ? tgt.labelClaim : p.labelClaim) || '', oninput: e => { if (isFdc) tgt.labelClaim = e.target.value; else p.labelClaim = e.target.value; } })
      ),
      (diss.releaseType === 'DR_A' || diss.releaseType === 'DR_B')
        ? h('label', { class: 'f' }, 'Vol. Media Acid (mL)', h('input', { type: 'text', inputmode: 'decimal', placeholder: '750', value: diss.drAcidVol || '750', oninput: e => { diss.drAcidVol = e.target.value; } }))
        : h('label', { class: 'f' }, 'Vol. Media Vm (mL) *', h('input', { type: 'text', inputmode: 'decimal', placeholder: '900', value: diss.volMedia || '900', oninput: e => { diss.volMedia = e.target.value; } })),
      (diss.releaseType === 'DR_A' || diss.releaseType === 'DR_B')
        ? h('label', { class: 'f' }, 'Vol. Media Buffer (mL)', h('input', { type: 'text', inputmode: 'decimal', placeholder: '1000', value: diss.drBufferVol || '1000', oninput: e => { diss.drBufferVol = e.target.value; } }))
        : h('label', { class: 'f' }, 'Vol. Aliquot Vs (mL)', h('input', { type: 'text', inputmode: 'decimal', placeholder: '10', value: diss.volSampling || '10', oninput: e => { diss.volSampling = e.target.value; } })),
      h('label', { class: 'f' }, 'FP Sampel Tambahan',
        h('input', { type: 'text', placeholder: '1', value: (isFdc ? tgt.fpSample : diss.fpSample) || '1', oninput: e => { if (isFdc) tgt.fpSample = e.target.value; else diss.fpSample = e.target.value; } })
      ),
      h('label', { class: 'f' }, 'Apparatus USP',
        h('select', { onchange: e => { diss.apparatus = e.target.value; } },
          ['II (Dayung)', 'I (Keranjang)', 'III (Silinder Bolak-Balik)', 'IV (Flow-Through Cell)'].map(ap =>
            h('option', { value: ap, selected: diss.apparatus === ap }, ap)
          )
        )
      ),
      h('label', { class: 'f' }, 'Kecepatan (RPM)',
        h('input', { type: 'text', inputmode: 'decimal', placeholder: '50', value: diss.rpm || '50', oninput: e => { diss.rpm = e.target.value; } })
      )
    ),
    h('label', { class: 'f' }, 'Koreksi Volume Multi-Titik',
      h('select', { onchange: e => { diss.replaceMode = e.target.value; } },
        h('option', { value: 'replace', selected: diss.replaceMode === 'replace' }, 'Ganti Media Baru (+ Vs × ΣPrior/Vm)'),
        h('option', { value: 'no_replace', selected: diss.replaceMode === 'no_replace' }, 'Tidak Diganti (Volume Berkurang Vm − k·Vs)'),
        h('option', { value: 'none', selected: diss.replaceMode === 'none' }, 'Single-Point / Tanpa Koreksi Volume')
      )
    )
  );

  const rightStdCol = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
    (p.quantMode === 'external_std' && (model.stdSets || []).length)
      ? (model.stdSets || []).map((s, si) => {
          const sp = getStdParamObj(s.id);
          return h('div', { style: 'padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface)' },
            h('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap' },
              h('div', { class: 'row', style: 'gap:6px;align-items:center' },
                h('span', { class: 'badge small info' }, '*STANDAR'),
                h('b', { style: 'font-size:12px' }, s.name),
                h('span', { class: 'small muted' }, `(${s.stdRows.length} inj)`)
              ),
              (si === 0 && model.stdSets.length > 1) ? h('button', {
                type: 'button', class: 'link small',
                onclick: () => {
                  const base = getStdParamObj(s.id);
                  model.stdSets.forEach(st2 => { S.stdParams[st2.id] = { ws: base.ws || '', ds: base.ds || '' }; });
                  renderParams();
                }
              }, 'Samakan ke semua') : null
            ),
            h('div', { class: 'grid', style: 'grid-template-columns:1fr 1fr;gap:8px' },
              h('label', { class: 'f' }, 'Ws (mg) *',
                h('input', { type: 'text', inputmode: 'decimal', placeholder: '50.0', value: sp.ws || '', oninput: e => { S.stdParams[s.id] = { ...(S.stdParams[s.id] || {}), ws: e.target.value }; } })
              ),
              h('label', { class: 'f' }, 'Ds (mL) *',
                h('input', { type: 'text', placeholder: '100*10/2', value: sp.ds || p.defaultDs || '', oninput: e => { S.stdParams[s.id] = { ...(S.stdParams[s.id] || {}), ds: e.target.value }; if (!p.defaultDs) p.defaultDs = e.target.value; } })
              )
            )
          );
        })
      : h('div', { style: 'padding:12px;border:1px dashed var(--line);border-radius:10px;background:var(--surface)', class: 'small muted' },
          p.quantMode === 'calib_linear' ? 'Mode Kurva Kalibrasi aktif — isi kadar deret standar pada panel di bawah.'
            : (p.quantMode === 'vierordt' ? 'Mode UV-Vis 2λ aktif — isi parameter X/Y pada panel di bawah.' : 'Belum ada set standar terdeteksi.'))
  );

  const card2 = h('div', { id: 'p3Sec2', class: 'card review-card is-uks p3-compact-form' },
    h('div', { class: 'mhead', style: 'margin-bottom:10px;flex-wrap:wrap;gap:6px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'p3-step-num' }, '2'),
        h('h2', { style: 'margin:0' }, 'Parameter Hitung & Standar')
      ),
      h('span', { class: 'badge small ' + (calcOk ? 'ok' : 'warn') }, calcOk ? '✓ Lengkap' : 'Lengkapi Parameter')
    ),
    h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:14px;align-items:start' }, leftCalcCol, rightStdCol),
    model.detectedCompounds && model.detectedCompounds.length >= 2 ? h('div', { style: 'margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--surface);border:1px solid var(--line)' },
      h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(175px,1fr))' },
        h('label', { class: 'f' }, 'Perlakuan Multi-Senyawa',
          h('select', { onchange: e => { p.peakMode = e.target.value; rebuild(); } },
            h('option', { value: 'auto', selected: p.peakMode === 'auto' }, `Deteksi Otomatis (${model.effectivePeakMode})`),
            h('option', { value: 'fdc', selected: p.peakMode === 'fdc' }, 'FDC Multi-Analit (Terpisah)'),
            h('option', { value: 'is', selected: p.peakMode === 'is' }, 'Internal Standard (IS)'),
            h('option', { value: 'sum_peaks', selected: p.peakMode === 'sum_peaks' }, 'Total Peak / Isomer')
          )
        ),
        (p.peakMode === 'is' || model.isActive) ? h('label', { class: 'f' }, 'Senyawa Internal Standard (IS)',
          h('select', { onchange: e => { p.isCompoundName = e.target.value; rebuild(); } },
            model.detectedCompounds.map(cn => h('option', { value: cn, selected: (p.isCompoundName || model.isCompoundName) === cn }, cn))
          )
        ) : null,
        (p.peakMode === 'sum_peaks' || model.sumActive) ? h('label', { class: 'checkline', style: 'margin-top:16px' },
          h('input', { type: 'checkbox', checked: Boolean(p.showIsomerRatio), onchange: e => { p.showIsomerRatio = e.target.checked; } }),
          h('span', null, 'Tampilkan proporsi % isomer di laporan')
        ) : null
      )
    ) : null,
    p.quantMode === 'calib_linear' ? (() => {
      const cCfg = (isFdc && tgt.calib) ? tgt.calib : (p.calib || (p.calib = createDefaultCalibConfig()));
      if (model.stdSets[0]) syncCalibLevelsFromStdRows(cCfg, model.stdSets[0], model.isActive);
      return h('div', { style: 'margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent-line)' },
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(145px,1fr));margin-bottom:8px' },
          h('label', { class: 'f' }, 'Input Kadar Deret',
            h('select', { onchange: e => { cCfg.mode = e.target.value; renderParams(); } },
              h('option', { value: 'direct_conc', selected: cCfg.mode !== 'ws_ds' }, 'Konsentrasi Langsung'),
              h('option', { value: 'ws_ds', selected: cCfg.mode === 'ws_ds' }, 'Dari Bobot Ws & Ds')
            )
          ),
          h('label', { class: 'f' }, 'Satuan Konsentrasi',
            h('select', { onchange: e => { cCfg.unit = e.target.value; renderParams(); } },
              h('option', { value: 'ug/mL', selected: cCfg.unit !== 'mg/mL' }, 'ug/mL (ppm)'),
              h('option', { value: 'mg/mL', selected: cCfg.unit === 'mg/mL' }, 'mg/mL')
            )
          ),
          h('label', { class: 'f' }, 'Syarat r Minimal',
            h('input', { type: 'text', value: cCfg.rMin || '0.999', oninput: e => { cCfg.rMin = e.target.value; } })
          ),
          h('label', { class: 'f' }, 'Syarat %y-intercept Maks',
            h('input', { type: 'text', value: cCfg.yIntMax || '2.0', oninput: e => { cCfg.yIntMax = e.target.value; } })
          )
        ),
        (cCfg.levels || []).length ? h('div', { class: 'tblwrap' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Level'), h('th', { class: 'ctr' }, 'n'), h('th', { class: 'lft' }, cCfg.mode === 'ws_ds' ? 'Ws (mg)' : `Conc (${cCfg.unit})`), cCfg.mode === 'ws_ds' ? h('th', { class: 'lft' }, 'Ds (mL)') : null, h('th', { class: 'num' }, 'Mean Respons'))),
            h('tbody', null, cCfg.levels.map(lv => h('tr', null,
              h('td', { class: 'lft' }, lv.label),
              h('td', { class: 'ctr' }, lv.nInj || 1),
              cCfg.mode === 'ws_ds'
                ? h('td', { class: 'lft' }, h('input', { type: 'text', value: lv.ws || '', style: 'width:90px', oninput: e => { lv.ws = e.target.value; } }))
                : h('td', { class: 'lft' }, h('input', { type: 'text', value: lv.conc || '', style: 'width:90px', oninput: e => { lv.conc = e.target.value; } })),
              cCfg.mode === 'ws_ds'
                ? h('td', { class: 'lft' }, h('input', { type: 'text', value: lv.ds || '', style: 'width:90px', oninput: e => { lv.ds = e.target.value; } }))
                : null,
              h('td', { class: 'num' }, isFinite(lv.meanResp) ? fmt(lv.meanResp, 2) : '–')
            )))
          )
        ) : h('div', { class: 'small muted' }, 'Belum ada injeksi deret standar terdeteksi.')
      );
    })() : null,
    p.quantMode === 'vierordt' ? (() => {
      const v = p.vierordt || (p.vierordt = createDefaultVierordtConfig());
      const renderStdSub = (sub, label) => h('div', { style: 'padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface)' },
        h('b', { style: 'font-size:12px;display:block;margin-bottom:6px' }, label),
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(100px,1fr))' },
          h('label', { class: 'f' }, 'Nama', h('input', { type: 'text', value: sub.name || '', oninput: e => { sub.name = e.target.value; } })),
          h('label', { class: 'f' }, 'Potensi (%)', h('input', { type: 'text', value: sub.stdPotency || '', oninput: e => { sub.stdPotency = e.target.value; } })),
          h('label', { class: 'f' }, 'L (mg)', h('input', { type: 'text', value: sub.labelClaim || '', oninput: e => { sub.labelClaim = e.target.value; } })),
          v.absSource === 'manual_a1pct' ? null : h('label', { class: 'f' }, 'Ws Std (mg)', h('input', { type: 'text', value: sub.ws || '', oninput: e => { sub.ws = e.target.value; } })),
          v.absSource === 'manual_a1pct' ? null : h('label', { class: 'f' }, 'Ds Std (mL)', h('input', { type: 'text', value: sub.ds || '', oninput: e => { sub.ds = e.target.value; } })),
          v.absSource === 'manual_a1pct' ? null : h('label', { class: 'f' }, 'Abs λ1', h('input', { type: 'text', value: sub.a1 || '', oninput: e => { sub.a1 = e.target.value; } })),
          v.absSource === 'manual_a1pct' ? null : h('label', { class: 'f' }, 'Abs λ2', h('input', { type: 'text', value: sub.a2 || '', oninput: e => { sub.a2 = e.target.value; } }))
        )
      );
      return h('div', { style: 'margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent-line)' },
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(130px,1fr));margin-bottom:8px' },
          h('label', { class: 'f' }, 'Metode UV-Vis 2λ',
            h('select', { onchange: e => { v.subMode = e.target.value; } },
              h('option', { value: 'simultaneous', selected: v.subMode !== 'q_abs' }, 'Simultaneous Equations'),
              h('option', { value: 'q_abs', selected: v.subMode === 'q_abs' }, 'Q-Absorbance Ratio')
            )
          ),
          h('label', { class: 'f' }, 'Sumber A(1%, 1cm)',
            h('select', { onchange: e => { v.absSource = e.target.value; renderParams(); } },
              h('option', { value: 'from_std', selected: v.absSource !== 'manual_a1pct' }, 'Hitung dari Std Murni X/Y'),
              h('option', { value: 'manual_a1pct', selected: v.absSource === 'manual_a1pct' }, 'Input Manual aX1, aX2, aY1, aY2')
            )
          ),
          h('label', { class: 'f' }, 'Tebal Kuvet b (cm)', h('input', { type: 'text', value: v.pathLength || '1', oninput: e => { v.pathLength = e.target.value; } }))
        ),
        v.absSource === 'manual_a1pct'
          ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(4,1fr);margin-bottom:8px' },
              h('label', { class: 'f' }, 'aX @ λ1', h('input', { type: 'text', value: v.ax1 || '', oninput: e => { v.ax1 = e.target.value; } })),
              h('label', { class: 'f' }, 'aX @ λ2', h('input', { type: 'text', value: v.ax2 || '', oninput: e => { v.ax2 = e.target.value; } })),
              h('label', { class: 'f' }, 'aY @ λ1', h('input', { type: 'text', value: v.ay1 || '', oninput: e => { v.ay1 = e.target.value; } })),
              h('label', { class: 'f' }, 'aY @ λ2', h('input', { type: 'text', value: v.ay2 || '', oninput: e => { v.ay2 = e.target.value; } }))
            )
          : null,
        h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(260px,1fr))' },
          renderStdSub(v.stdX, `Komponen X (λ1 = ${v.lambda1 || '243'} nm)`),
          renderStdSub(v.stdY, `Komponen Y (λ2 = ${v.lambda2 || '222'} nm)`)
        )
      );
    })() : null
  );
  box.append(card2);

  // ==================== KARTU 3: TITIK WAKTU & OVERRIDE DU (RINGKAS ALA BU/CU) ====================
  const card3 = h('div', { id: 'p3Sec3', class: 'card review-card is-sample p3-compact-form' },
    h('div', { class: 'mhead', style: 'flex-wrap:wrap;gap:6px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'p3-step-num' }, '3'),
        h('h2', { style: 'margin:0' }, 'Pengenceran & Titik Waktu Disolusi')
      ),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
        h('span', { class: 'badge small ok' }, `Du efektif = ${fmtSmartNum(vmNum)} × ${fpParsed.valid ? fmtSmartNum(fpParsed.value, 3) : '1'} = ${fmtSmartNum(duAutoVal, 2)} mL`),
        h('button', { type: 'button', class: 'btn small', onclick: () => openPasteWeightsModal() }, 'Tempel Du Titik'),
        allPts.length ? h('button', { type: 'button', class: 'btn small', onclick: () => { S._overrideDuOpen = !S._overrideDuOpen; renderParams(); } }, S._overrideDuOpen ? 'Tutup Override ▲' : 'Override Du / Titik ▾') : null
      )
    ),
    !S._overrideDuOpen ? h('div', { class: 'small muted', style: 'margin-top:4px' },
      allPts.length
        ? `${(model.groups || []).length} kelompok · ${allPts.length} titik waktu memakai Du otomatis ${fmtSmartNum(duAutoVal, 2)} mL (klik "Override Du / Titik" jika berbeda antar tahap).`
        : 'Belum ada kelompok vessel terpetakan.'
    ) : h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-top:8px' },
      allPts.map(({ gName, pt }) => {
        const pp = getPointParamObj(pt.id);
        return h('label', { class: 'f' }, `${gName}: ${pt.name}`,
          h('input', { type: 'text', placeholder: `Otomatis: ${fmtSmartNum(duAutoVal)} mL`, value: pp.du || '', oninput: e => { S.pointParams[pt.id] = { ...(S.pointParams[pt.id] || {}), du: e.target.value }; } })
        );
      })
    )
  );
  box.append(card3);

  // ==================== KARTU 4: KRITERIA USP <711> & SST (SUMMARY CHIPS + TOGGLE ALA BU/CU) ====================
  const critChips = [];
  if (diss.releaseType === 'IR') {
    critChips.push(`Q = ${(isFdc ? tgt.qLimit : diss.qLimit) || '80'}%`, `T = ${diss.samplingTimes || '45'} mnt`, `Stage: ${diss.stageOverride || 'auto'}`);
  } else if (diss.releaseType === 'DR_A' || diss.releaseType === 'DR_B') {
    critChips.push(`Acid ≤ ${diss.drAcidMax || '10'}%`, `Buffer Q = ${diss.drBufferQ || '75'}%`);
  } else {
    critChips.push(`ER ${(diss.erSpecs || []).length} titik waktu`);
  }
  (p.sstRules || []).forEach(r => {
    const meta = SST_PARAM_META[r.param] || { label: r.param };
    const opTxt = r.op === 'max' ? `≤ ${r.max}` : (r.op === 'min' ? `≥ ${r.min}` : `${r.min}–${r.max}`);
    critChips.push(`${r.source === 'uks' ? 'UKS' : 'Std'} ${meta.label} ${opTxt}`);
  });

  const card4 = h('div', { id: 'p3Sec4', class: 'card review-card is-crit p3-compact-form' },
    h('div', { class: 'mhead', style: 'flex-wrap:wrap;gap:6px' },
      h('div', { class: 'mhead-title' },
        h('span', { class: 'p3-step-num' }, '4'),
        h('h2', { style: 'margin:0' }, 'Kriteria Disolusi USP <711> & SST')
      ),
      h('button', { type: 'button', class: 'btn small', onclick: () => { S._critOpen = !S._critOpen; renderParams(); } }, S._critOpen ? 'Lipat Kriteria ▲' : 'Ubah Kriteria ▾')
    ),
    !S._critOpen ? h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px' },
      critChips.map(tx => h('span', { class: 'badge small', style: 'background:var(--surface);border:1px solid var(--line);font-weight:600' }, tx))
    ) : h('div', { style: 'margin-top:10px' },
      diss.releaseType === 'IR' ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(170px,1fr))' },
        h('label', { class: 'f' }, 'Batas Disolusi Q (%)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: '80', value: (isFdc ? tgt.qLimit : diss.qLimit) || '80', oninput: e => { if (isFdc) tgt.qLimit = e.target.value; else diss.qLimit = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'Waktu Sampling T (menit)',
          h('input', { type: 'text', placeholder: 'Misal: 15, 30, 45', value: diss.samplingTimes || '45', oninput: e => { diss.samplingTimes = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'Tahap Evaluasi (Stage)',
          h('select', { onchange: e => { diss.stageOverride = e.target.value; } },
            h('option', { value: 'auto', selected: diss.stageOverride === 'auto' }, 'Otomatis (n≤6 S1, n≤12 S2, n>12 S3)'),
            h('option', { value: 'S1', selected: diss.stageOverride === 'S1' }, 'Paksa Evaluasi S1'),
            h('option', { value: 'S2', selected: diss.stageOverride === 'S2' }, 'Paksa Evaluasi S2'),
            h('option', { value: 'S3', selected: diss.stageOverride === 'S3' }, 'Paksa Evaluasi S3')
          )
        )
      ) : null,
      (diss.releaseType === 'DR_A' || diss.releaseType === 'DR_B') ? h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(170px,1fr))' },
        h('label', { class: 'f' }, 'Batas Maks Tahap Acid (%)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: '10', value: diss.drAcidMax || '10', oninput: e => { diss.drAcidMax = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'Waktu Acid (menit)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: '120', value: diss.drAcidTime || '120', oninput: e => { diss.drAcidTime = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'Batas Q Tahap Buffer (%)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: '75', value: diss.drBufferQ || '75', oninput: e => { diss.drBufferQ = e.target.value; } })
        ),
        h('label', { class: 'f' }, 'Waktu Buffer (menit)',
          h('input', { type: 'text', inputmode: 'decimal', placeholder: '45', value: diss.drBufferTime || '45', oninput: e => { diss.drBufferTime = e.target.value; } })
        )
      ) : null,
      diss.releaseType === 'ER' ? h('div', null,
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' },
          h('strong', { style: 'font-size:12px' }, 'Spesifikasi Multi-Titik Extended Release (L1 / L2 / L3)'),
          h('button', { type: 'button', class: 'btn small', onclick: () => { diss.erSpecs.push({ time: '720', label: '12 jam', min: '85', max: '' }); renderParams(); } }, '+ Tambah Titik ER')
        ),
        diss.erSpecs.map((sp, si) => h('div', { class: 'diss-er-spec-row' },
          h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Waktu (mnt)', value: sp.time || '', oninput: e => { sp.time = e.target.value; } }),
          h('input', { type: 'text', placeholder: 'Label (mis. 1 jam)', value: sp.label || '', oninput: e => { sp.label = e.target.value; } }),
          h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Min (%)', value: sp.min || '', oninput: e => { sp.min = e.target.value; } }),
          h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Max (kosong=NLT)', value: sp.max || '', oninput: e => { sp.max = e.target.value; } }),
          h('button', { type: 'button', class: 'btn small', onclick: () => { if (diss.erSpecs.length > 1) { diss.erSpecs.splice(si, 1); renderParams(); } } }, '✕')
        ))
      ) : null,
      h('div', { style: 'margin-top:10px;padding-top:8px;border-top:1px dashed var(--line)' },
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:6px' },
          h('strong', { style: 'font-size:12px' }, 'Kriteria Kesesuaian Sistem (SST)'),
          h('button', {
            type: 'button', class: 'btn small',
            onclick: () => {
              p.sstRules = p.sstRules || [];
              p.sstRules.push({ id: `sst_${Date.now()}`, source: 'std', sourceMatch: '', param: 'rsd', op: 'max', min: '', max: '2.0', manualVal: '', customLabel: '' });
              renderParams();
            }
          }, '+ Aturan SST')
        ),
        (p.sstRules || []).map((rule, ri) => h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-bottom:5px' },
          h('select', { style: 'width:110px', onchange: e => { rule.source = e.target.value; renderParams(); } },
            h('option', { value: 'std', selected: rule.source === 'std' }, 'Standar'),
            h('option', { value: 'uks', selected: rule.source === 'uks' }, 'UKS'),
            h('option', { value: 'manual', selected: rule.source === 'manual' }, 'Manual')
          ),
          h('select', { style: 'width:140px', onchange: e => { rule.param = e.target.value; renderParams(); } },
            Object.entries(SST_PARAM_META).map(([k, m]) => h('option', { value: k, selected: rule.param === k }, m.label))
          ),
          h('select', { style: 'width:90px', onchange: e => { rule.op = e.target.value; renderParams(); } },
            h('option', { value: 'max', selected: rule.op === 'max' }, 'NMT (≤)'),
            h('option', { value: 'min', selected: rule.op === 'min' }, 'NLT (≥)'),
            h('option', { value: 'range', selected: rule.op === 'range' }, 'Rentang')
          ),
          rule.op !== 'max' ? h('input', { type: 'text', placeholder: 'Min', style: 'width:75px', value: rule.min || '', oninput: e => { rule.min = e.target.value; } }) : null,
          rule.op !== 'min' ? h('input', { type: 'text', placeholder: 'Max', style: 'width:75px', value: rule.max || '', oninput: e => { rule.max = e.target.value; } }) : null,
          h('button', { type: 'button', class: 'btn small', onclick: () => { p.sstRules.splice(ri, 1); renderParams(); } }, '✕')
        ))
      )
    )
  );
  box.append(card4);
}

// ==================== STEP 4: CHARTS & HASIL DISOLUSI ====================
function shortDissGroupLabels(groups) {
  const names = (groups || []).map(gr => String(gr.group?.name || ''));
  if (names.length < 2) return names;
  const splitParts = names.map(nm => nm.split(/\s+[—–]\s+/));
  if (splitParts.every(ps => ps.length === 2) && splitParts.every(ps => ps[0] === splitParts[0][0])) {
    return splitParts.map(ps => ps[1]);
  }
  return names;
}

function buildAssaySvgChart(ar) {
  const groups = ar.groupResults || [];
  const allPts = groups.flatMap(g => g.tpRows).filter(t => isFinite(t.avgPct));
  const hasTime = allPts.some(t => isFinite(t.timeMin));
  const showLegend = hasTime && groups.length > 1;
  const W = 540, H = showLegend ? 216 : 200, padL = 44, padR = 16, padT = showLegend ? 32 : 18, padB = 34;
  const pW = W - padL - padR, pH = H - padT - padB;
  const maxT = hasTime ? Math.max(45, ...allPts.map(t => t.timeMin || 0)) : Math.max(1, groups.length);
  const minY = 0, maxY = Math.max(115, ...allPts.map(t => t.maxPct || t.avgPct || 100));

  const xOf = (tVal, idx, totalSlots = allPts.length) => padL + (hasTime ? (tVal / maxT) : ((idx + 0.5) / Math.max(1, totalSlots))) * pW;
  const yOf = v => padT + pH - ((Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * pH;

  const colors = ['#0f766e', '#1d4ed8', '#7c3aed', '#d97706', '#e11d48'];
  const shortLabels = shortDissGroupLabels(groups);

  let legendSvg = '';
  if (showLegend) {
    let lx = padL;
    groups.forEach((gr, gi) => {
      const col = colors[gi % colors.length];
      const lbl = shortLabels[gi] || gr.group.name;
      legendSvg += `<circle cx="${lx + 4}" cy="11" r="3.5" fill="${col}"/>`;
      legendSvg += `<text x="${lx + 11}" y="14" font-size="9" font-weight="600" fill="#334155">${escHtml(lbl.slice(0, 22))}</text>`;
      lx += Math.min(130, 20 + Math.max(5, lbl.length) * 5.2);
    });
  }

  let qLines = '';
  const qVal = toNum(ar.qLimit || 80);
  if (ar.relType !== 'ER' && isFinite(qVal)) {
    const yQ = yOf(qVal);
    qLines += `<line x1="${padL}" y1="${yQ}" x2="${W - padR}" y2="${yQ}" stroke="#ef4444" stroke-dasharray="4 3" stroke-width="1.2"/>`;
    qLines += `<text x="${W - padR - 2}" y="${yQ - 3}" text-anchor="end" font-size="9" fill="#ef4444" font-weight="700">Q = ${fmt(qVal, 0)}%</text>`;
    const yQ5 = yOf(qVal + 5);
    qLines += `<line x1="${padL}" y1="${yQ5}" x2="${W - padR}" y2="${yQ5}" stroke="#10b981" stroke-dasharray="2 3" stroke-width="1"/>`;
  } else if (ar.relType === 'ER' && Array.isArray(ar.stageEval?.details)) {
    ar.stageEval.details.forEach(d => {
      const cx = xOf(toNum(d.sp.time), 0);
      if (isFinite(d.lo) && isFinite(d.hi)) {
        const y1 = yOf(d.hi), y2 = yOf(d.lo);
        qLines += `<rect x="${cx - 8}" y="${y1}" width="16" height="${Math.max(4, y2 - y1)}" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1"/>`;
      } else if (isFinite(d.lo)) {
        const yLo = yOf(d.lo);
        qLines += `<line x1="${cx - 10}" y1="${yLo}" x2="${cx + 10}" y2="${yLo}" stroke="#10b981" stroke-width="2"/>`;
      }
    });
  }

  let paths = '';
  let xLbls = '';
  if (hasTime) {
    groups.forEach((gr, gi) => {
      const col = colors[gi % colors.length];
      const pts = gr.tpRows.filter(t => isFinite(t.avgPct));
      if (!pts.length) return;
      const coords = pts.map((t, ti) => ({ x: xOf(t.timeMin || 0, ti), y: yOf(t.avgPct), v: t.avgPct }));
      if (coords.length >= 2) {
        const dStr = coords.map((c, ci) => `${ci === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
        paths += `<path d="${dStr}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>`;
      }
      coords.forEach(c => {
        paths += `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#fff" stroke="${col}" stroke-width="2"/>`;
        paths += `<text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="${col}">${fmt(c.v, 1)}%</text>`;
      });
    });
    const uniqT = [...new Set(allPts.map(t => t.timeMin).filter(isFinite))].sort((a, b) => a - b);
    uniqT.forEach(tv => {
      const xx = xOf(tv, 0);
      xLbls += `<text x="${xx}" y="${H - 12}" text-anchor="middle" font-size="9" fill="#475569">${fmtSmartNum(tv)} mnt</text>`;
    });
  } else {
    const slottedGroups = groups.map((gr, gi) => ({ gr, gi, lbl: shortLabels[gi] || gr.group.name, pts: gr.tpRows.filter(t => isFinite(t.avgPct)) }))
      .filter(it => it.pts.length > 0);
    const totalSlots = Math.max(1, slottedGroups.length);
    const usePointLabel = slottedGroups.length === 1 && slottedGroups[0].pts.length > 1;
    if (usePointLabel) {
      const col = colors[0];
      const pts = slottedGroups[0].pts;
      pts.forEach((t, ti) => {
        const xx = xOf(0, ti, pts.length);
        const yy = yOf(t.avgPct);
        if (isFinite(t.minPct) && isFinite(t.maxPct) && t.maxPct > t.minPct) {
          paths += `<line x1="${xx.toFixed(1)}" y1="${yOf(t.minPct).toFixed(1)}" x2="${xx.toFixed(1)}" y2="${yOf(t.maxPct).toFixed(1)}" stroke="${col}" stroke-width="2" opacity="0.4"/>`;
        }
        paths += `<circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2.2"/>`;
        paths += `<text x="${xx.toFixed(1)}" y="${(yy - 8).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="${col}">${fmt(t.avgPct, 1)}%</text>`;
        xLbls += `<text x="${xx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="9" fill="#475569">${escHtml(t.pointName)}</text>`;
      });
    } else {
      slottedGroups.forEach((it, si) => {
        const col = colors[it.gi % colors.length];
        const t = it.pts[it.pts.length - 1];
        const xx = xOf(0, si, totalSlots);
        const yy = yOf(t.avgPct);
        if (isFinite(t.minPct) && isFinite(t.maxPct) && t.maxPct > t.minPct) {
          const yMin = yOf(t.minPct), yMax = yOf(t.maxPct);
          paths += `<line x1="${xx.toFixed(1)}" y1="${yMin.toFixed(1)}" x2="${xx.toFixed(1)}" y2="${yMax.toFixed(1)}" stroke="${col}" stroke-width="2.2" opacity="0.45"/>`;
          paths += `<line x1="${(xx - 6).toFixed(1)}" y1="${yMin.toFixed(1)}" x2="${(xx + 6).toFixed(1)}" y2="${yMin.toFixed(1)}" stroke="${col}" stroke-width="1.5" opacity="0.6"/>`;
          paths += `<line x1="${(xx - 6).toFixed(1)}" y1="${yMax.toFixed(1)}" x2="${(xx + 6).toFixed(1)}" y2="${yMax.toFixed(1)}" stroke="${col}" stroke-width="1.5" opacity="0.6"/>`;
        }
        paths += `<circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="5" fill="#fff" stroke="${col}" stroke-width="2.4"/>`;
        const lblY = isFinite(t.maxPct) ? Math.min(yy, yOf(t.maxPct)) - 7 : yy - 8;
        paths += `<text x="${xx.toFixed(1)}" y="${Math.max(padT + 9, lblY).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${col}">${fmt(t.avgPct, 1)}%</text>`;
        const xTxt = t.pointName && t.pointName !== 'Utama' && slottedGroups.length <= 2 ? `${it.lbl} (${t.pointName})` : it.lbl;
        xLbls += `<text x="${xx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="9" font-weight="600" fill="#475569">${escHtml(xTxt.slice(0, 20))}</text>`;
      });
    }
  }

  // Grid & Y labels
  let grid = '';
  [0, 25, 50, 75, 100].forEach(yv => {
    const yy = yOf(yv);
    grid += `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="#e2e8f0" stroke-width="0.8"/>`;
    grid += `<text x="${padL - 5}" y="${yy + 3}" text-anchor="end" font-size="9" fill="#64748b">${yv}%</text>`;
  });

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:${showLegend ? 225 : 210}px;display:block" aria-label="Kurva Profil Disolusi">${legendSvg}${grid}${qLines}${paths}${xLbls}</svg>`;
}

function drawAssayCanvasChart(ar, W = 620, H = 200) {
  if (typeof document === 'undefined') return '';
  const cvs = document.createElement('canvas');
  cvs.width = W; cvs.height = H;
  const ctx = cvs.getContext && cvs.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  const groups = ar.groupResults || [];
  const allPts = groups.flatMap(g => g.tpRows).filter(t => isFinite(t.avgPct));
  const hasTime = allPts.some(t => isFinite(t.timeMin));
  const showLegend = hasTime && groups.length > 1;
  const padL = 46, padR = 18, padT = showLegend ? 32 : 18, padB = 30;
  const pW = W - padL - padR, pH = H - padT - padB;
  const maxT = hasTime ? Math.max(45, ...allPts.map(t => t.timeMin || 0)) : Math.max(1, groups.length);
  const maxY = Math.max(115, ...allPts.map(t => t.maxPct || 100));
  const xOf = (tVal, idx, totalSlots = allPts.length) => padL + (hasTime ? (tVal / maxT) : ((idx + 0.5) / Math.max(1, totalSlots))) * pW;
  const yOf = v => padT + pH - (Math.max(0, Math.min(maxY, v)) / maxY) * pH;
  const cols = ['#0f766e', '#1d4ed8', '#7c3aed', '#d97706', '#e11d48'];
  const shortLabels = shortDissGroupLabels(groups);

  if (showLegend) {
    let lx = padL;
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'left';
    groups.forEach((gr, gi) => {
      const col = cols[gi % cols.length];
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(lx + 4, 13, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#334155';
      const lbl = (shortLabels[gi] || gr.group.name).slice(0, 22);
      ctx.fillText(lbl, lx + 11, 16);
      lx += Math.min(140, 22 + Math.max(5, lbl.length) * 5.8);
    });
  }

  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#64748b'; ctx.textAlign = 'right';
  [0, 25, 50, 75, 100].forEach(yv => {
    const yy = yOf(yv);
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
    ctx.fillText(`${yv}%`, padL - 6, yy + 3);
  });
  const qVal = toNum(ar.qLimit || 80);
  if (isFinite(qVal)) {
    const yQ = yOf(qVal);
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(padL, yQ); ctx.lineTo(W - padR, yQ); ctx.stroke(); ctx.restore();
  }
  if (hasTime) {
    groups.forEach((gr, gi) => {
      const col = cols[gi % cols.length];
      const pts = gr.tpRows.filter(t => isFinite(t.avgPct));
      if (!pts.length) return;
      ctx.strokeStyle = col; ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((t, ti) => {
        const xx = xOf(t.timeMin || 0, ti), yy = yOf(t.avgPct);
        if (ti === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      });
      ctx.stroke();
      pts.forEach((t, ti) => {
        const xx = xOf(t.timeMin || 0, ti), yy = yOf(t.avgPct);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(xx, yy, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    });
  } else {
    const slotted = groups.map((gr, gi) => ({ gr, gi, lbl: shortLabels[gi] || gr.group.name, pts: gr.tpRows.filter(t => isFinite(t.avgPct)) }))
      .filter(it => it.pts.length > 0);
    ctx.textAlign = 'center';
    slotted.forEach((it, si) => {
      const col = cols[it.gi % cols.length];
      const t = it.pts[it.pts.length - 1];
      const xx = xOf(0, si, Math.max(1, slotted.length)), yy = yOf(t.avgPct);
      if (isFinite(t.minPct) && isFinite(t.maxPct) && t.maxPct > t.minPct) {
        ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(xx, yOf(t.minPct)); ctx.lineTo(xx, yOf(t.maxPct)); ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = col; ctx.fillStyle = '#fff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(xx, yy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 10px sans-serif';
      ctx.fillText(`${fmt(t.avgPct, 1)}%`, xx, Math.max(padT + 10, (isFinite(t.maxPct) ? Math.min(yy, yOf(t.maxPct)) : yy) - 7));
      ctx.fillStyle = '#475569'; ctx.font = '10px sans-serif';
      ctx.fillText(it.lbl.slice(0, 20), xx, H - 10);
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
  const diss = ensureDissCfg(p);
  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  const isMultiAnalyte = analyteList.length > 1;
  const activeIdx = Math.min(S._activeP4AnalyteIdx || 0, analyteList.length - 1);
  const ar = analyteList[activeIdx] || res;

  // 1. Action Toolbar (.row.p4-actions matching Assay & BU/CU)
  box.append(h('div', { class: 'row p4-actions', style: 'justify-content:space-between;margin-bottom:12px;flex-wrap:wrap' },
    h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'btn primary small', onclick: () => exportPDF() }, 'Unduh Laporan (PDF)'),
      h('button', { type: 'button', class: 'btn small', onclick: () => printReportWindow() }, 'Pratinjau Cetak (Print)'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { const blob = new Blob(['\uFEFF' + buildDelimitedExport(',')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Disolusi_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.csv`; a.click(); } }, 'Unduh CSV Hasil'),
      h('button', { type: 'button', class: 'btn small', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(buildDelimitedExport('\t')); } }, 'Salin sebagai Tabel (TSV)')
    ),
    h('span', { class: 'small muted' }, APP_VERSION)
  ));

  // 2. Multi-Analyte Sub-tabs
  if (isMultiAnalyte) {
    box.append(h('div', { class: 'card', style: 'margin-bottom:12px;padding:10px 14px' },
      h('div', { class: 'mhead', style: 'margin-bottom:6px;flex-wrap:wrap;gap:6px' },
        h('strong', { style: 'font-size:12.5px' }, res.isVierordt ? 'Ringkasan Multi-Komponen UV-Vis 2λ' : `Ringkasan Multi-Analit FDC (${analyteList.length} Zat Aktif)`),
        h('span', { class: 'badge ' + (res.allPass ? 'ok' : 'err') }, res.allPass ? 'Semua MS' : 'Ada TMS')
      ),
      h('div', { class: 'subtab-bar' },
        analyteList.map((a, idx) => h('button', {
          type: 'button', class: 'subtab-pill' + (activeIdx === idx ? ' active' : ''),
          onclick: () => { S._activeP4AnalyteIdx = idx; renderResults(); }
        }, `${a.analyteName} `, h('span', { class: 'badge small ' + (a.allPass ? 'ok' : 'err'), style: 'margin-left:4px' }, isFinite(a.overallPct) ? `${fmt(a.overallPct, 1)}%` : '–')))
      )
    ));
  }

  // Helpers matching BU/CU & Assay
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

  // 3. Executive Hero Grid (.p4-hero-grid matching BU/CU & Assay)
  const se = ar.stageEval || {};
  const badgeCls = se.pass === true ? 'ok' : (se.pass === false ? 'err' : 'warn');
  const gResults = ar.groupResults || [];
  const isPairedAB = gResults.length === 2
    && gResults.some(gr => gr.tpRows.length && gr.tpRows.every(t => t.phase === 'acid'))
    && gResults.some(gr => gr.tpRows.length && gr.tpRows.every(t => t.phase !== 'acid'));
  const shortLabels = shortDissGroupLabels(gResults);
  const heroHeadline = se.pass === true ? 'MEMENUHI SYARAT DISOLUSI'
    : (se.pass === false ? 'TIDAK MEMENUHI SYARAT' : 'MENUNGGU KELENGKAPAN DATA');
  const prodHeader = (p.sampleName || 'Produk Uji') + (p.sampleBatch ? ` (${p.sampleBatch})` : '');

  box.append(h('div', { class: 'p4-hero-grid' },
    h('div', { class: 'f2-box ' + badgeCls },
      h('div', null,
        h('div', { style: 'font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--muted);margin-bottom:2px' },
          `Evaluasi Profil Disolusi USP <711> (${diss.releaseType})`),
        h('div', { class: 'f2-score-val' }, heroHeadline),
        h('div', { class: 'small muted', style: 'margin-top:2px' }, `${prodHeader} · ${se.statusText || se.stage || 'S1'}`),
        se.nextStep ? h('div', { class: 'small', style: 'color:var(--warn);font-weight:600;margin-top:4px' }, `Saran USP <711>: ${se.nextStep}`) : null,
        h('div', { class: 'p4-kpi-strip' },
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, gResults.length >= 2 && !isPairedAB ? 'Rata-rata Gabungan' : 'Rata-rata Akhir'), h('div', { class: `k-val ${badgeCls}` }, isFinite(ar.overallPct) ? `${fmt(ar.overallPct, 1)}%` : '–')),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, 'Min – Max'), h('div', { class: 'k-val' }, (isFinite(ar.overallMin) && isFinite(ar.overallMax)) ? `${fmt(ar.overallMin, 1)}–${fmt(ar.overallMax, 1)}%` : '–')),
          h('div', { class: 'p4-kpi-cell' }, h('div', { class: 'k-lbl' }, '%RSD'), h('div', { class: 'k-val' }, isFinite(ar.overallRsd) ? `${fmt(ar.overallRsd, 2)}%` : '–'))
        ),
        (gResults.length >= 2 && !isPairedAB) ? h('div', { style: 'display:flex;flex-direction:column;gap:4px;margin-top:8px' },
          gResults.map((gr, gi) => {
            const gse = gr.stageEval || {};
            const gCls = gse.pass === true ? 'ok' : (gse.pass === false ? 'err' : 'warn');
            return h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 8px;border-radius:6px;background:var(--surface);border:1px solid var(--line);font-size:11.5px' },
              h('span', { class: 'row', style: 'gap:6px;font-weight:600' },
                h('span', { class: `badge small ${gCls}` }, gse.stage || 'S1'),
                shortLabels[gi] || gr.group.name
              ),
              h('span', { style: 'font-weight:700' }, isFinite(gse.avg) ? `${fmt(gse.avg, 1)}% · ${gse.pass === true ? 'MS' : (gse.pass === false ? 'TMS' : '–')}` : '–')
            );
          })
        ) : null,
        ar.pot?.displayStr ? h('div', { class: 'small muted', style: 'margin-top:8px' }, `Potensi Standar: ${ar.pot.displayStr} · L = ${fmtSmartNum(toNum((ar.profile && ar.profile.labelClaim) || p.labelClaim))} mg`) : null
      ),
      h('div', { class: 'p4-hero-meta' }, h('span', null, `Tanggal: ${p.analysisDate || '–'}`), h('span', null, `Scientist AD: ${p.scientist || '–'}`))
    ),
    h('div', { class: 'card', style: 'margin:0;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between' },
      h('div', { class: 'mhead', style: 'margin-bottom:6px' },
        h('b', { style: 'font-size:12.5px' }, 'Kurva Profil Disolusi (% Terlarut)'),
        h('span', { class: `diss-stage-badge ${badgeCls}` }, se.stage || 'S1')
      ),
      h('div', { html: buildAssaySvgChart(ar) })
    )
  ));

  // 4. Unified SST Card RIGHT AFTER Hero Grid (matching Assay & BU/CU order)
  const stdSetsView = (S.model?.isFdc && S.model?.analyteModels?.[activeIdx]) ? S.model.analyteModels[activeIdx].stdSets : (S.model?.stdSets || []);
  const uksSetsView = S.model?.uksSets || [];
  const sstOnlyRows = (ar.criteriaRows || []).filter(c => !String(c.kind || '').startsWith('diss_'));
  if (stdSetsView.length || uksSetsView.length) {
    box.append(
      h('div', { class: 'card review-card is-std' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
          h('div', { class: 'mhead-title' },
            h('span', { class: 'sec-chip std' }, 'SST'),
            h('h2', { style: 'margin:0' }, 'Uji Kesesuaian Sistem (*STANDAR)')
          ),
          makeSummaryPill('SST', sstOnlyRows)
        ),
        stdSetsView.map(s => {
          const st = ar.stdStatsMap[s.id];
          if (!st) return null;
          return h('div', { style: 'margin-bottom:10px' },
            h('div', { class: 'sst-subhead' }, h('span', null, `*STANDAR — ${s.name}`), h('span', { class: 'submeta' }, `Ws: ${fmtSmartNum(st.ws)} mg · Ds: ${st.dsRaw || fmtSmartNum(st.ds)} mL · Avg: ${fmt(st.meanArea, 4)} · %RSD: ${fmt(st.rsdArea, 2)}%`)),
            h('div', { class: 'tblwrap', style: 'margin:0' },
              h('table', { class: 'tbl tbl-compact' },
                h('thead', null, h('tr', null, h('th', { class: 'ctr', style: 'width:56px' }, 'No.'), h('th', { class: 'lft' }, 'Nama'), h('th', { class: 'num' }, 'Area'), h('th', { class: 'ctr' }, 'Tailing'), h('th', { class: 'ctr' }, 'Plates'))),
                h('tbody', null, s.stdRows.map((r, ri) => h('tr', null,
                  h('td', { class: 'ctr' }, ri + 1),
                  h('td', { class: 'lft' }, r.name),
                  h('td', { class: 'num' }, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–'),
                  h('td', { class: 'ctr' }, isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 2) : '–'),
                  h('td', { class: 'ctr' }, isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '–')
                )))
              )
            )
          );
        }),
        uksSetsView.map(u => {
          const ust = res.uksStatsMap && res.uksStatsMap[u.id];
          return h('div', { style: 'margin-bottom:10px' },
            h('div', { class: 'sst-subhead' }, h('span', null, `*${u.name.toUpperCase()}`), h('span', { class: 'submeta' }, ust ? `n=${ust.n} · Avg ${fmt(ust.meanArea, 4)} · %RSD ${fmt(ust.rsdArea, 2)}%` : '')),
            h('div', { class: 'tblwrap', style: 'margin:0' },
              h('table', { class: 'tbl tbl-compact' },
                h('thead', null, h('tr', null, h('th', { class: 'ctr', style: 'width:56px' }, 'No.'), h('th', { class: 'lft' }, 'Injeksi UKS'), h('th', { class: 'ctr' }, 'RT'), h('th', { class: 'num' }, 'Area'), h('th', { class: 'ctr' }, 'Tailing'), h('th', { class: 'ctr' }, 'Plates'))),
                h('tbody', null, u.rows.map((r, ui) => h('tr', null,
                  h('td', { class: 'ctr' }, ui + 1),
                  h('td', { class: 'lft' }, r.name),
                  h('td', { class: 'ctr' }, isFinite(toNum(r.rt)) ? fmt(toNum(r.rt), 3) : '–'),
                  h('td', { class: 'num' }, isFinite(toNum(r.area)) ? fmt(toNum(r.area), 4) : '–'),
                  h('td', { class: 'ctr' }, isFinite(toNum(r.tail)) ? fmt(toNum(r.tail), 2) : '–'),
                  h('td', { class: 'ctr' }, isFinite(toNum(r.plates)) ? fmt(toNum(r.plates), 0) : '–')
                )))
              )
            )
          );
        }),
        sstOnlyRows.length ? h('div', { class: 'sst-crit-divider' },
          h('div', { class: 'sst-crit-divider-head' }, h('b', null, 'Evaluasi Kriteria SST'), makeSummaryPill('Total SST', sstOnlyRows)),
          h('div', { class: 'tblwrap', style: 'margin:0' },
            h('table', { class: 'tbl tbl-compact tbl-crit' },
              h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Komponen'), h('th', { class: 'lft' }, 'Parameter'), h('th', { class: 'ctr' }, 'Hasil'), h('th', { class: 'ctr' }, 'Kriteria Penerimaan'), h('th', { class: 'ctr' }, 'Kesimpulan'))),
              h('tbody', null, sstOnlyRows.map(cr => h('tr', null,
                h('td', { class: 'lft', style: 'font-weight:700' }, cr.component || cr.componentGroup || ''),
                h('td', { class: 'lft' }, cr.parameter || ''),
                h('td', { class: 'ctr crit-val ' + (cr.pass === false ? 'bad' : (cr.pass === true ? 'ok-cell' : '')) }, cr.resultText || '–'),
                h('td', { class: 'ctr' }, cr.criteriaText || '–'),
                h('td', { class: 'ctr' }, makeStatusBadge(cr.pass))
              )))
            )
          )
        ) : null
      )
    );
  }

  // 5. Per-Group Timepoint Matrix Tables
  gResults.forEach(gr => {
    const tps = gr.tpRows || [];
    if (!tps.length) return;
    const vNos = [...new Set(tps.flatMap(t => t.vesselCells.map(c => c.vesselNo)))].sort((a, b) => a - b);
    const hasCorrDiff = tps.some(t => t.vesselCells.some(c => isFinite(c.cumCorr) && c.cumCorr > 0.001));
    const gse = gr.stageEval;
    const gCls = gse?.pass === true ? 'ok' : (gse?.pass === false ? 'err' : 'warn');

    box.append(
      h('div', { class: 'card review-card is-sample' },
        h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
          h('div', { class: 'mhead-title' },
            h('span', { class: 'sec-chip smp' }, `*${gr.group.name.toUpperCase()}`),
            h('span', { class: 'small muted' }, hasCorrDiff ? `Terkoreksi Volume (${diss.replaceMode === 'replace' ? 'Ganti Media ' : 'Non-Replace '}Vs=${diss.volSampling} mL)` : `${vNos.length} vessel · Langsung / Single-Point`)
          ),
          gse ? h('span', { class: `badge small ${gCls}` }, `${gse.stage || 'S1'} · ${gse.pass === true ? 'MS' : (gse.pass === false ? 'TMS' : 'Belum Lengkap')}`) : null
        ),
        h('div', { class: 'tblwrap', style: 'margin:0' },
          h('table', { class: 'diss-tp-matrix' },
            h('thead', null,
              h('tr', null,
                h('th', null, 'Vessel'),
                tps.map(t => h('th', null, t.pointName))
              )
            ),
            h('tbody', null,
              vNos.map(vNo => h('tr', null,
                h('td', null, h('b', null, `Vessel ${vNo}`)),
                tps.map(t => {
                  const matching = t.vesselCells.filter(c => c.vesselNo === vNo && isFinite(c.pctDiss));
                  const val = matching.length ? mean(matching.map(c => c.pctDiss)) : NaN;
                  const corr = matching.length ? mean(matching.map(c => c.cumCorr || 0)) : 0;
                  const qRef = t.phase === 'acid' ? (toNum(diss.drAcidMax) || 10) : (ar.relType === 'ER' ? NaN : (ar.qLimit || 80));
                  let cellCls = '';
                  if (isFinite(val) && isFinite(qRef)) {
                    if (t.phase === 'acid') cellCls = val <= qRef ? 'diss-cell-ok' : 'diss-cell-err';
                    else cellCls = val >= qRef ? 'diss-cell-ok' : 'diss-cell-err';
                  }
                  return h('td', { class: cellCls, title: corr > 0.001 ? `Raw: ${fmt(val - corr, 2)}% (+${fmt(corr, 2)}% koreksi volume)` : '' },
                    isFinite(val) ? `${fmt(val, 1)}%` : '–'
                  );
                })
              )),
              h('tr', { class: 'diss-row-summary' },
                h('td', null, 'Rata-rata'),
                tps.map(t => h('td', null, isFinite(t.avgPct) ? `${fmt(t.avgPct, 1)}%` : '–'))
              ),
              h('tr', null,
                h('td', null, 'Min / Max'),
                tps.map(t => h('td', { class: 'small muted' }, (isFinite(t.minPct) && isFinite(t.maxPct)) ? `${fmt(t.minPct, 1)}% – ${fmt(t.maxPct, 1)}%` : '–'))
              ),
              h('tr', null,
                h('td', null, '%RSD'),
                tps.map(t => h('td', { class: 'small muted' }, isFinite(t.rsdPct) ? `${fmt(t.rsdPct, 2)}%` : '–'))
              )
            )
          )
        )
      )
    );
  });

  // 6. Similarity f2 Comparison if multi-batch curves exist
  if (ar.f2Comparisons && ar.f2Comparisons.length) {
    box.append(
      h('div', { class: 'card review-card is-uks' },
        h('h3', { style: 'margin-top:0' }, 'Perbandingan Kemiripan Profil Disolusi (Faktor Similarity f2)'),
        ar.f2Comparisons.map(fc => h('div', { class: 'diss-f2-strip' },
          h('strong', null, `${fc.refName} vs ${fc.testName}`),
          h('span', { class: 'badge ' + (fc.pass ? 'ok' : 'err') }, `f2 = ${fmt(fc.f2, 1)} (${fc.pass ? 'Identik ≥ 50' : 'Tidak Identik < 50'})`),
          h('span', { class: 'small muted' }, `Dihitung dari ${fc.nPoints} titik waktu`)
        ))
      )
    );
  }

  // 7. Calibration Curve Card (if calib_linear)
  if (ar.quantMode === 'calib_linear' && ar.calibResult) {
    const cr = ar.calibResult;
    const calUrl = (typeof drawCalibCanvasChart === 'function') ? drawCalibCanvasChart(ar, cr, 580, 185) : '';
    box.append(
      h('div', { class: 'card review-card is-uks' },
        h('div', { class: 'mhead' },
          h('div', { class: 'mhead-title' },
            h('span', { class: 'sec-chip uks' }, 'KURVA KALIBRASI'),
            h('h3', { style: 'margin:0' }, cr.valid ? `y = ${fmtSmartNum(cr.a, 4)}x ${cr.b >= 0 ? '+' : '-'} ${fmtSmartNum(Math.abs(cr.b), 4)} (r = ${fmt(cr.r, 5)})` : 'Kurva Kalibrasi')
          )
        ),
        calUrl ? h('img', { src: calUrl, alt: 'Kurva Kalibrasi', style: 'max-width:100%;border:1px solid var(--line);border-radius:8px;margin-bottom:8px' }) : null,
        (cr.points || []).length ? h('div', { class: 'tblwrap' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Level'), h('th', { class: 'ctr' }, 'n'), h('th', { class: 'ctr' }, `Conc (${cr.unit})`), h('th', { class: 'num' }, 'Mean Respons'), h('th', { class: 'ctr' }, 'Back-Calc'), h('th', { class: 'ctr' }, '%Recovery'))),
            h('tbody', null, cr.points.map(pt => h('tr', null,
              h('td', { class: 'lft' }, pt.label || pt.level?.key || ''),
              h('td', { class: 'ctr' }, pt.level?.nInj || 1),
              h('td', { class: 'ctr' }, fmtSmartNum(pt.x, 4)),
              h('td', { class: 'num' }, fmt(pt.y, 4)),
              h('td', { class: 'ctr' }, isFinite(pt.calcConc) ? fmtSmartNum(pt.calcConc, 4) : '–'),
              h('td', { class: 'ctr' }, isFinite(pt.backCalcPct) ? `${fmt(pt.backCalcPct, 1)}%` : '–')
            )))
          )
        ) : null
      )
    );
  }

  // 8. Vierordt 2λ Matrix Card
  if (res.isVierordt && res.vierordtMatrix) {
    const vm = res.vierordtMatrix;
    box.append(
      h('div', { class: 'card review-card is-uks' },
        h('h3', { style: 'margin-top:0' }, `Matriks Absorptivitas UV-Vis 2λ (${vm.subMode === 'q_abs' ? 'Q-Absorbance' : 'Simultaneous Equations'})`),
        h('div', { class: 'tblwrap' },
          h('table', { class: 'tbl tbl-compact' },
            h('thead', null, h('tr', null, h('th', { class: 'ctr' }, 'λ1'), h('th', { class: 'ctr' }, 'λ2'), h('th', { class: 'ctr' }, 'b (cm)'), h('th', { class: 'ctr' }, 'aX @ λ1'), h('th', { class: 'ctr' }, 'aX @ λ2'), h('th', { class: 'ctr' }, 'aY @ λ1'), h('th', { class: 'ctr' }, 'aY @ λ2'))),
            h('tbody', null, h('tr', null,
              h('td', { class: 'ctr' }, vm.lambda1),
              h('td', { class: 'ctr' }, vm.lambda2),
              h('td', { class: 'ctr' }, fmtSmartNum(vm.bLen)),
              h('td', { class: 'ctr' }, isFinite(vm.aX1) ? fmt(vm.aX1, 3) : '–'),
              h('td', { class: 'ctr' }, isFinite(vm.aX2) ? fmt(vm.aX2, 3) : '–'),
              h('td', { class: 'ctr' }, isFinite(vm.aY1) ? fmt(vm.aY1, 3) : '–'),
              h('td', { class: 'ctr' }, isFinite(vm.aY2) ? fmt(vm.aY2, 3) : '–')
            ))
          )
        )
      )
    );
  }

  // 9. Bottom Unified RINGKASAN Criteria Card (matching Assay & BU/CU with row-merging)
  const critRows = ar.criteriaRows || [];
  const cTbody = h('tbody');
  let ci = 0, seenDiss = false;
  while (ci < critRows.length) {
    const curGrp = critRows[ci].componentGroup || critRows[ci].component || '';
    let span = 1;
    while (curGrp && ci + span < critRows.length && (critRows[ci + span].componentGroup || '') === curGrp && !critRows[ci + span].component) span++;
    for (let k = 0; k < span; k++) {
      const cr = critRows[ci + k];
      const isSep = !seenDiss && String(cr.kind || '').startsWith('diss_') && ci > 0;
      if (isSep) seenDiss = true;
      const tr = h('tr', { class: isSep ? 'crit-sep' : '' });
      if (k === 0) tr.append(h('td', { rowSpan: span, class: span > 1 ? 'merged-cell lft' : 'lft', style: 'font-weight:700' }, curGrp));
      tr.append(
        h('td', { class: 'lft' }, cr.parameter || ''),
        h('td', { class: 'ctr crit-val ' + (cr.pass === false ? 'bad' : (cr.pass === true ? 'ok-cell' : '')) }, cr.resultText || '–'),
        h('td', { class: 'ctr' }, cr.criteriaText || '–'),
        h('td', { class: 'ctr' }, makeStatusBadge(cr.pass))
      );
      cTbody.append(tr);
    }
    ci += span;
  }

  box.append(
    h('div', { class: 'card review-card is-crit' },
      h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
        h('div', { class: 'mhead-title' },
          h('span', { class: 'sec-chip crt' }, 'RINGKASAN'),
          h('h2', { style: 'margin:0' }, 'Kriteria Penerimaan & Kesimpulan Evaluasi')
        ),
        makeSummaryPill('Kriteria', critRows)
      ),
      h('div', { class: 'tblwrap', style: 'margin:0' },
        h('table', { class: 'tbl tbl-compact tbl-crit' },
          h('colgroup', null, h('col', { style: 'width:22%' }), h('col', { style: 'width:26%' }), h('col', { style: 'width:20%' }), h('col', { style: 'width:15%' }), h('col', { style: 'width:17%' })),
          h('thead', null, h('tr', null, h('th', { class: 'lft' }, 'Komponen'), h('th', { class: 'lft' }, 'Parameter'), h('th', { class: 'ctr' }, 'Hasil'), h('th', { class: 'ctr' }, 'Kriteria Penerimaan'), h('th', { class: 'ctr' }, 'Kesimpulan'))),
          cTbody
        )
      )
    )
  );
}

// ==================== STEP 4 EXPORTS (CSV / TSV / PRINT / PDF) ====================
function buildDelimitedExport(sep) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const lines = [];
  const row = arr => lines.push(arr.map(v => {
    const s = String(v ?? '');
    return (sep === ',' && (s.includes(',') || s.includes('"'))) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(sep));

  row([`LAPORAN ANALISA DISOLUSI (${diss.releaseType})`]);
  row(['Produk', p.sampleName || '-', 'Batch', p.sampleBatch || '-', 'Apparatus', diss.apparatus, 'RPM', diss.rpm]);
  row(['Tanggal Analisa', p.analysisDate || '-', 'Scientist AD', p.scientist || '-', 'Potensi', res.pot?.displayStr || '-']);
  row([]);

  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  analyteList.forEach(ar => {
    row([`ANALIT: ${ar.analyteName}`]);
    (ar.groupResults || []).forEach(gr => {
      row([`*${gr.group.name}`]);
      row(['Titik Waktu', 'Vessel', 'Area Sampel', '% Raw', '+ Koreksi Vol', '% Terlarut (Disolusi)']);
      gr.tpRows.forEach(t => {
        t.vesselCells.forEach(c => {
          row([
            t.pointName, `V${c.vesselNo}`,
            isFinite(c.area) ? fmtDot(c.area, 4) : '',
            isFinite(c.pctUncorr) ? fmtDot(c.pctUncorr, 2) : '',
            isFinite(c.cumCorr) ? fmtDot(c.cumCorr, 2) : '0',
            isFinite(c.pctDiss) ? fmtDot(c.pctDiss, 1) : ''
          ]);
        });
        row([t.pointName, 'Rata-rata', '', '', '', isFinite(t.avgPct) ? fmtDot(t.avgPct, 1) : '']);
      });
      row([]);
    });
  });

  row(['KRITERIA PENERIMAAN']);
  row(['Komponen', 'Parameter', 'Hasil', 'Syarat', 'Kesimpulan']);
  (res.criteriaRows || []).forEach(c => {
    row([c.componentGroup || c.component || '', c.parameter, c.resultText, c.criteriaText, c.pass === true ? 'Memenuhi Syarat' : (c.pass === false ? 'TMS' : '-')]);
  });
  return lines.join('\n');
}

function printReportWindow() {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const w = window.open('', '_blank', 'width=960,height=740');
  if (!w) { alert('Izinkan popup browser untuk mencetak laporan.'); return; }
  const rowsHtml = (res.groupResults || []).map(gr => `
    <h3>${escHtml(gr.group.name)}</h3>
    <table><thead><tr><th>Titik Waktu</th><th>Vessel</th><th>Area</th><th>% Disolusi</th></tr></thead><tbody>
      ${gr.tpRows.map(t => t.vesselCells.map(c => `<tr><td>${escHtml(t.pointName)}</td><td>V${c.vesselNo}</td><td>${isFinite(c.area) ? fmt(c.area, 4) : '-'}</td><td><b>${isFinite(c.pctDiss) ? fmt(c.pctDiss, 1) + '%' : '-'}</b></td></tr>`).join('')
        + `<tr style="background:#eff6ff;font-weight:bold"><td colspan="3">Rata-rata (${escHtml(t.pointName)}) · Min ${fmt(t.minPct, 1)}% · Max ${fmt(t.maxPct, 1)}% · %RSD ${fmt(t.rsdPct, 2)}%</td><td>${fmt(t.avgPct, 1)}%</td></tr>`).join('')}
    </tbody></table>`).join('');
  w.document.write(`<!DOCTYPE html><html><head><title>Laporan Disolusi - ${escHtml(p.sampleName || '')}</title><style>body{font-family:sans-serif;font-size:12px;margin:20px}table{width:100%;border-collapse:collapse;margin-bottom:14px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:center}th{background:#f1f5f9}</style></head><body><h2>LAPORAN ANALISA DISOLUSI (${escHtml(diss.releaseType)})</h2><p>Produk: <b>${escHtml(p.sampleName || '-')}</b> · Batch: <b>${escHtml(p.sampleBatch || '-')}</b> · Apparatus ${escHtml(diss.apparatus)} (${escHtml(diss.rpm)} rpm)</p><p>Tanggal: ${escHtml(p.analysisDate || '-')} · Scientist AD: ${escHtml(p.scientist || '-')}</p>${rowsHtml}<h3>Kesimpulan USP &lt;711&gt;: ${escHtml(res.stageEval?.statusText || '-')}</h3><script>window.onload=()=>window.print();<\/script></body></html>`);
  w.document.close();
}

function exportPDF() {
  const res = computeAssayResults();
  const jsPDFClass = window.jspdf && window.jspdf.jsPDF;
  if (!jsPDFClass) { printReportWindow(); return; }
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const doc = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const textDark = [15, 23, 42], textMuted = [100, 116, 139], accentTeal = [15, 118, 110];
  doc.setFillColor(240, 253, 250);
  doc.rect(14, 10, 182, 18, 'F');
  doc.setFillColor(...accentTeal);
  doc.rect(14, 10, 182, 1.4, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...textDark);
  doc.text(`LAPORAN ANALISA DISOLUSI (${diss.releaseType}) - ${(p.sampleName || 'PRODUK').toUpperCase()}`, 105, 16.5, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...textMuted);
  doc.text(`Batch: ${p.sampleBatch || '-'}  |  Apparatus ${diss.apparatus} (${diss.rpm} rpm)  |  Scientist: ${p.scientist || '-'}  |  ${APP_VERSION}`, 105, 24, { align: 'center' });

  let curY = 32;
  const chartImg = drawAssayCanvasChart(res, 620, 190);
  if (chartImg && typeof doc.addImage === 'function') {
    doc.addImage(chartImg, 'PNG', 14, curY, 182, 54);
    curY += 58;
  }

  (res.groupResults || []).forEach(gr => {
    const body = [];
    gr.tpRows.forEach(t => {
      t.vesselCells.forEach(c => {
        body.push([t.pointName, `V${c.vesselNo}`, isFinite(c.area) ? fmt(c.area, 4) : '-', fmtSmartNum(t.effParams.L), `${fmtSmartNum(t.effParams.duEff)}`, isFinite(c.pctDiss) ? `${fmt(c.pctDiss, 1)}%` : '-']);
      });
      body.push([{ content: `Rata-rata (${t.pointName}) · Min ${fmt(t.minPct, 1)}% · Max ${fmt(t.maxPct, 1)}% · %RSD ${fmt(t.rsdPct, 2)}%`, colSpan: 5, styles: { fontStyle: 'bold', fillColor: [239, 246, 255] } }, { content: `${fmt(t.avgPct, 1)}%`, styles: { fontStyle: 'bold', fillColor: [239, 246, 255] } }]);
    });
    doc.autoTable({ startY: curY, head: [['Titik Waktu', 'Vessel', 'Area', 'L (mg)', 'Du (mL)', '% Disolusi']], body, theme: 'grid', styles: { fontSize: 7.5 }, margin: { left: 14, right: 14 } });
    curY = doc.lastAutoTable.finalY + 5;
  });

  doc.autoTable({
    startY: curY,
    head: [['Komponen', 'Parameter', 'Hasil', 'Syarat', 'Kesimpulan']],
    body: (res.criteriaRows || []).map(c => [c.component || c.componentGroup || '', c.parameter, c.resultText, c.criteriaText, c.pass === true ? 'Memenuhi Syarat' : (c.pass === false ? 'TMS' : 'N/A')]),
    theme: 'grid', styles: { fontSize: 7.5 }, margin: { left: 14, right: 14 }
  });
  curY = doc.lastAutoTable.finalY + 6;
  doc.autoTable({
    startY: curY,
    head: [['Dilakukan oleh :', 'Diperiksa oleh :']],
    body: [[{ content: p.scientist || '', styles: { minCellHeight: 18, valign: 'bottom', halign: 'center' } }, { content: '', styles: { minCellHeight: 18 } }]],
    theme: 'grid', margin: { left: 14, right: 14 }
  });
  doc.save(`Laporan_Disolusi_${(p.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`);
}

// ==================== STEP 5: EKSPOR GOOGLE SHEETS MASTER TEMPLATE ('Disolusi' & 'Cover') ====================
function renderSend() {
  const sendBox = $('#sendList');
  if (!sendBox) return;
  sendBox.innerHTML = '';
  if (typeof renderFolderStatus === 'function') renderFolderStatus();
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const res = computeAssayResults();
  const baseGroups = res.groupResults || [];

  if (!baseGroups.length) {
    sendBox.append(h('div', { style: 'padding:16px;text-align:center;border:1px dashed var(--line);border-radius:10px;color:var(--muted);font-size:13px' },
      'Data Disolusi belum tersedia. Lengkapi pada Langkah 1–3 terlebih dahulu.'));
    if ($('#btnExportNewSheet')) $('#btnExportNewSheet').disabled = true;
    if ($('#btnExportExistingSheet')) $('#btnExportExistingSheet').disabled = true;
    return;
  }

  S.includeGroup = S.includeGroup || {};
  baseGroups.forEach(gr => {
    if (S.includeGroup[gr.group.id] === undefined) S.includeGroup[gr.group.id] = true;
  });
  const selectedGroups = baseGroups.filter(gr => S.includeGroup[gr.group.id]);

  sendBox.append(
    h('div', { class: 'mhead', style: 'margin-bottom:8px;flex-wrap:wrap;gap:6px' },
      h('b', { style: 'font-size:13.5px' }, `Kelompok Disolusi ke Tab 'Disolusi' (${selectedGroups.length}/${baseGroups.length} · ${diss.releaseType})`),
      res.stageEval?.pass === true
        ? h('span', { class: 'badge ok' }, 'Parameter Lengkap')
        : (res.stageEval?.pass === false ? h('span', { class: 'badge err' }, 'Ada Kelompok TMS') : h('span', { class: 'badge warn' }, 'Periksa Data'))
    ),
    h('div', { style: 'display:flex;flex-direction:column;gap:6px' },
      baseGroups.map(gr => {
        const gse = gr.stageEval || res.stageEval || {};
        const vCount = (gr.tpRows || []).reduce((a, tp) => a + (tp.vesselCells || []).length, 0);
        const cls = gse.pass === true ? 'ok' : (gse.pass === false ? 'err' : 'warn');
        const lblVal = isFinite(gse.avg) ? `Avg ${fmt(gse.avg, 1)}% · ${gse.stage || 'S1'}` : (gse.stage || 'S1');
        return h('label', { style: 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);cursor:pointer;flex-wrap:wrap' },
          h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
            h('input', { type: 'checkbox', checked: Boolean(S.includeGroup[gr.group.id]), onchange: e => { S.includeGroup[gr.group.id] = e.target.checked; renderSend(); } }),
            h('span', { class: 'badge small info' }, gse.stage || 'S1'),
            h('b', null, gr.group.name),
            h('span', { class: 'small muted' }, `(${gr.tpRows.length} titik · ${vCount} vessel)`)
          ),
          h('span', { class: `badge small ${cls}` }, lblVal)
        );
      })
    )
  );

  const btnNew = $('#btnExportNewSheet');
  if (btnNew) btnNew.textContent = 'Buat Spreadsheet Baru (Tab Disolusi)';
  const btnEx = $('#btnExportExistingSheet');
  if (btnEx) btnEx.textContent = 'Perbarui Tab Disolusi & Cover pada File Terhubung';
  if (typeof renderExportedList === 'function') renderExportedList();
}

function makeSheetFormulaHelpers(sheetLocale) {
  const useCommaDec = isCommaDecimalLocale(sheetLocale);
  const fArgSep = useCommaDec ? ';' : ',';
  const fNum = (n) => {
    const num = Number(n);
    const s = Number.isFinite(num) ? String(num) : '0';
    return useCommaDec ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s;
  };
  const fExpr = (expr) => {
    const raw = String(expr == null ? '' : expr).replace(/(^|[^\d])\.(\d)/g, '$10.$2');
    return useCommaDec ? raw.replace(/(\d)\.(\d)/g, '$1,$2') : raw;
  };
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

async function populateSingleDisolusiTab(spreadsheetId, targetSheetId, targetTitle, ar, res, p, diss, sheetLocale, sheetsForCover = null) {
  const { fNum, fExpr, fValOrExpr } = makeSheetFormulaHelpers(sheetLocale);
  const updates = [];
  const prof = ar.profile || p;
  const potEff = isFinite(ar.pot?.pEff) ? ar.pot.pEff * (ar.pot?.mrFactor || 1) : 100;
  updates.push(
    { range: `${quoteTab(targetTitle)}!A3`, values: [[`DISOLUSI ${(p.sampleName || 'PRODUK').toUpperCase()}${res.isFdc ? ' - ' + ar.analyteName.toUpperCase() : ''} (${diss.releaseType})`]] },
    { range: `${quoteTab(targetTitle)}!B6:B7`, values: [[`: ${p.analysisDate || '-'}`], [`: ${p.scientist || '-'}`]] },
    { range: `${quoteTab(targetTitle)}!B11:B15`, values: [[prof.stdName || p.stdName || '-'], [prof.stdLsa || p.stdLsa || '-'], [ar.pot?.displayStr || '-'], [prof.stdEd || p.stdEd || '-'], [prof.stdManufacturer || p.stdManufacturer || '-']] },
    { range: `${quoteTab(targetTitle)}!F11:F15`, values: [[p.sampleName || '-'], [p.sampleBatch || '-'], [p.sampleMfgDate || '-'], [p.sampleEd || '-'], [p.sampleManufacturer || '-']] }
  );

  const allBlocks = (ar.groupResults || []).flatMap(gr =>
    gr.tpRows.map(tp => ({ groupName: gr.group.name, tp }))
  );
  const clearRows = Math.max(160, 32 + allBlocks.length * 16 + 30);

  // Clear row 21 downward cleanly before writing dynamic Std & Vessel blocks
  try {
    await call(SHEETS, 'update_spreadsheet', {
      spreadsheetId,
      requests: [{ unmergeCells: { range: { sheetId: targetSheetId, startRowIndex: 20, endRowIndex: clearRows + 20, startColumnIndex: 0, endColumnIndex: 10 } } }]
    });
  } catch {}
  updates.push({
    range: `${quoteTab(targetTitle)}!A21:I${clearRows}`,
    values: Array.from({ length: clearRows - 20 }, () => ['', '', '', '', '', '', '', '', ''])
  });

  // Dynamic Standard table starting at R21
  const stdSetsList = (res.isFdc && S.model?.analyteModels)
    ? ((S.model.analyteModels.find(am => am.profile === ar.profile) || {}).stdSets || S.model?.stdSets || [])
    : (S.model?.stdSets || []);
  const firstStd = stdSetsList[0];
  const firstStdSt = firstStd ? ar.stdStatsMap[firstStd.id] : null;
  let nStd = 5;
  if (firstStd && firstStdSt) {
    nStd = Math.max(5, firstStd.stdRows.length);
    const stdEndR = 20 + nStd;
    const stdRowsOut = [];
    for (let i = 0; i < nStd; i++) {
      const r = firstStd.stdRows[i];
      if (i === 0) {
        stdRowsOut.push([
          1,
          firstStdSt.ws || '',
          fValOrExpr(firstStdSt.dsRaw || firstStdSt.ds),
          r && isFinite(r.area) ? r.area : '',
          fExpr(`=AVERAGE(D21:D${stdEndR})`),
          fExpr(`=STDEV(D21:D${stdEndR})`),
          fExpr(`=F21/E21*100`),
          r && isFinite(r.tail) ? r.tail : ''
        ]);
      } else {
        stdRowsOut.push([
          i + 1, '', '',
          r && isFinite(r.area) ? r.area : '',
          '', '', '',
          r && isFinite(r.tail) ? r.tail : ''
        ]);
      }
    }
    updates.push({ range: `${quoteTab(targetTitle)}!A21:H${stdEndR}`, values: stdRowsOut });
    updates.push({ range: `${quoteTab(targetTitle)}!H${stdEndR + 1}`, values: [[fExpr(`=AVERAGE(H21:H${stdEndR})`)]] });
  }

  let curR = Math.max(28, 21 + nStd + 2);
  // IMPORTANT: Store raw UNCORRECTED expression string per (group, phase, vessel)
  // so multi-point volume correction NEVER double-counts prior cumulative terms!
  const prevRawExprByVessel = new Map();
  const vs = toNum(diss.volSampling) || 0;
  const isDirectNumericMode = ar.quantMode !== 'external_std' || Boolean(ar.useIs);

  allBlocks.forEach(blk => {
    const { groupName, tp } = blk;
    const lbl = groupName && groupName !== 'Disolusi'
      ? (tp.pointName === 'Utama' ? groupName : `${groupName} — ${tp.pointName}`)
      : tp.pointName;
    updates.push({
      range: `${quoteTab(targetTitle)}!A${curR}:G${curR + 1}`,
      values: [
        [`*${lbl}`, '', '', '', '', '', ''],
        ['No', 'Area Sampel', 'Ds', 'Du', 'L', 'P', '% Disolusi']
      ]
    });
    const startDataR = curR + 2;
    const dataRows = [];
    const vm = tp.effParams.vm || 900;
    const tpKey = `${groupName}::${tp.phase}`;

    tp.vesselCells.forEach((c, ci) => {
      const rn = startDataR + ci;
      const vKey = `${tpKey}::${c.vesselNo}`;
      const priorRawExprs = prevRawExprByVessel.get(vKey) || [];
      let cellGVal = '';

      if (isDirectNumericMode) {
        cellGVal = isFinite(c.pctDiss) ? fNum(c.pctDiss) : '';
      } else {
        const rawExpr = `(B${rn}/$E$21)*($B$21/$E$${startDataR})*($D$${startDataR}/$C$${startDataR})*$F$${startDataR}`;
        const k = priorRawExprs.length;
        let formulaStr = `=${rawExpr}`;
        if (k > 0 && vs > 0 && vm > 0 && diss.replaceMode !== 'none') {
          const priorAddTerms = priorRawExprs
            .map(pe => `(${pe})*(${fNum(vs)}/${fNum(vm)})`)
            .join('+');
          if (diss.replaceMode === 'replace') {
            formulaStr = `=${rawExpr}+${priorAddTerms}`;
          } else if (diss.replaceMode === 'no_replace') {
            formulaStr = `=(${rawExpr})*((${fNum(vm)}-${k}*${fNum(vs)})/${fNum(vm)})+${priorAddTerms}`;
          }
        }
        cellGVal = fExpr(formulaStr);
        prevRawExprByVessel.set(vKey, [...priorRawExprs, rawExpr]);
      }

      dataRows.push([
        `V${c.vesselNo}`,
        isFinite(c.area) ? c.area : '',
        ci === 0 ? fValOrExpr(firstStdSt?.dsRaw || firstStdSt?.ds || p.defaultDs) : '',
        ci === 0 ? fNum(tp.effParams.duEff) : '',
        ci === 0 ? fNum(tp.effParams.L) : '',
        ci === 0 ? fNum(potEff) : '',
        cellGVal
      ]);
    });
    const endDataR = startDataR + Math.max(0, dataRows.length - 1);
    updates.push({ range: `${quoteTab(targetTitle)}!A${startDataR}:G${endDataR}`, values: dataRows });

    const sumR = endDataR + 1;
    updates.push({
      range: `${quoteTab(targetTitle)}!E${sumR}:G${sumR + 3}`,
      values: [
        ['Min', '', fExpr(`=MIN(G${startDataR}:G${endDataR})`)],
        ['Max', '', fExpr(`=MAX(G${startDataR}:G${endDataR})`)],
        ['Rata-rata', '', fExpr(`=AVERAGE(G${startDataR}:G${endDataR})`)],
        ['%RSD', '', fExpr(`=STDEV(G${startDataR}:G${endDataR})/G${sumR + 2}*100`)]
      ]
    });
    curR = sumR + 5;
  });

  // Acceptance Criteria & Signatures
  const critStartR = curR + 1;
  updates.push({
    range: `${quoteTab(targetTitle)}!A${critStartR}:F${critStartR + 1}`,
    values: [
      ['Kriteria Penerimaan', '', '', '', '', ''],
      ['Komponen', 'Parameter', 'Hasil', '', 'Kriteria Penerimaan', 'Kesimpulan']
    ]
  });
  const critBody = (ar.criteriaRows || []).map(cr => [
    cr.component || cr.componentGroup || '',
    cr.parameter || '',
    cr.resultText || '-',
    '',
    cr.criteriaText || '-',
    cr.pass === true ? 'Memenuhi Syarat' : (cr.pass === false ? 'TMS' : '-')
  ]);
  if (critBody.length) {
    updates.push({
      range: `${quoteTab(targetTitle)}!A${critStartR + 2}:F${critStartR + 1 + critBody.length}`,
      values: critBody
    });
  }
  const sigR = critStartR + critBody.length + 4;
  updates.push({
    range: `${quoteTab(targetTitle)}!A${sigR}:C${sigR + 4}`,
    values: [
      ['Dilakukan oleh :', '', 'Diperiksa oleh :'],
      ['', '', ''], ['', '', ''], ['', '', ''],
      [p.scientist || '', '', '']
    ]
  });

  // Sync Cover Tab on Opsi 2
  if (sheetsForCover) {
    const coverSheet = sheetsForCover.find(s => s.properties.title.trim().toLowerCase() === 'cover');
    if (coverSheet) {
      const ct = coverSheet.properties.title;
      updates.push({
        range: `${quoteTab(ct)}!B3:B7`,
        values: [[`: ${p.sampleName || '-'}`], [`: ${p.sampleBatch || '-'}`], [`: ${p.projectName || '-'}`], [`: ${p.analysisDate || '-'}`], [`: ${p.methodRef || '-'}`]]
      });
      const ep = ar.endpointTp;
      if (ep) {
        const vals6 = ep.vesselCells.slice(0, 6).map(c => isFinite(c.pctDiss) ? `${fmt(c.pctDiss, 1)}%` : '-').join(' | ');
        const qShow = ar.qLimit || 80;
        updates.push({
          range: `${quoteTab(ct)}!B36:E36`,
          values: [[ep.pointName, vals6, `Avg ${fmt(ep.avgPct, 1)}% (Min ${fmt(ep.minPct, 1)}%, Max ${fmt(ep.maxPct, 1)}%)`, `T ${ep.pointName} ≥ ${fmt(qShow, 0)}% (Q)`]]
        });
      }
    }
  }

  await call(SHEETS, 'batch_update_values', { spreadsheetId, data: updates });
}

async function populateMasterKadarTab(spreadsheetId, res, opts = {}) {
  const p = S.params || createBlankParams();
  const diss = ensureDissCfg(p);
  const sp = await call(SHEETS, 'get_spreadsheet', {
    spreadsheetId,
    fields: ['properties.title', 'properties.locale', 'sheets.properties(sheetId,title)']
  });
  const sheetLocale = sp?.properties?.locale || 'en_US';
  const sheets = [...(sp?.sheets || [])];
  let disoSheet = sheets.find(s => s.properties.title.trim().toLowerCase() === 'disolusi');
  let createdDiso = false;

  if (!disoSheet) {
    if (opts.isNewCopy) {
      throw new Error('Tab "Disolusi" tidak ditemukan pada Master Template.');
    }
    assertTemplate(CONFIG.masterTemplate);
    const msp = await call(SHEETS, 'get_spreadsheet', {
      spreadsheetId: CONFIG.masterTemplate,
      fields: ['sheets.properties(sheetId,title)']
    });
    const tplDiso = (msp?.sheets || []).find(s => s.properties.title.trim().toLowerCase() === 'disolusi');
    if (tplDiso) {
      log('Tab "Disolusi" belum ada di file tujuan — menyalin dari Master Template…', 'i');
      try {
        const existingIds = new Set(sheets.map(s => s.properties?.sheetId));
        let copied;
        if (!S.backendUrl && !S.gasUrl && typeof ensureToken === 'function') {
          const token = await ensureToken();
          const resp = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(CONFIG.masterTemplate)}/sheets/${encodeURIComponent(String(tplDiso.properties.sheetId))}:copyTo`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ destinationSpreadsheetId: spreadsheetId })
          });
          copied = await resp.json().catch(() => ({}));
          if (!resp.ok) throw new Error(copied?.error?.message || `HTTP ${resp.status}`);
        } else {
          copied = await call(SHEETS, 'copy_sheet_to', {
            sourceSpreadsheetId: CONFIG.masterTemplate,
            sourceSheetId: tplDiso.properties.sheetId,
            destinationSpreadsheetId: spreadsheetId
          });
        }
        let newSid = copied?.sheetId ?? copied?.properties?.sheetId;
        if (newSid == null) {
          const sp2 = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
          const added = (sp2?.sheets || []).find(s => !existingIds.has(s.properties?.sheetId));
          newSid = added?.properties?.sheetId;
        }
        if (newSid == null) throw new Error('Gagal mendapatkan sheetId baru saat menyalin tab "Disolusi".');
        await call(SHEETS, 'update_spreadsheet', {
          spreadsheetId,
          requests: [{ updateSheetProperties: { properties: { sheetId: newSid, title: 'Disolusi' }, fields: 'title' } }]
        });
        disoSheet = { properties: { sheetId: newSid, title: 'Disolusi' } };
        sheets.push(disoSheet);
        createdDiso = true;
      } catch (err) {
        const msg = String(err?.message || err || '');
        const isAuthOrPermErr = /belum terhubung|unauthenticated|401|ditolak|permission|access|forbidden|403|kedaluwarsa|api_key|quota/i.test(msg);
        const isUnsupportedCopy = /tidak dikenali|unknown|unsupported|not found|404|405/i.test(msg);
        if (isAuthOrPermErr || !isUnsupportedCopy) throw err;
        log(`copy_sheet_to tidak tersedia (${msg}) — membuat tab "Disolusi" baru…`, 'w');
      }
    }
    if (!disoSheet) {
      const addRes = await call(SHEETS, 'update_spreadsheet', {
        spreadsheetId,
        requests: [{ addSheet: { properties: { title: 'Disolusi' } } }]
      });
      let newSid = addRes?.replies?.[0]?.addSheet?.properties?.sheetId;
      if (newSid == null) {
        const sp2 = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
        const found = (sp2?.sheets || []).find(s => s.properties.title.trim().toLowerCase() === 'disolusi');
        newSid = found?.properties?.sheetId;
      }
      disoSheet = { properties: { sheetId: newSid, title: 'Disolusi' } };
      sheets.push(disoSheet);
      createdDiso = true;
    }
  }
  const disoTitle = disoSheet.properties.title;
  const disoSheetId = disoSheet.properties.sheetId;

  // Opsi 1 New Copy: remove all non-Disolusi tabs cleanly
  if (opts.isNewCopy) {
    const delReqs = sheets
      .filter(s => s.properties.sheetId !== disoSheetId)
      .map(s => ({ deleteSheet: { sheetId: s.properties.sheetId } }));
    if (delReqs.length) {
      await call(SHEETS, 'update_spreadsheet', { spreadsheetId, requests: delReqs });
    }
  }

  const analyteList = (Array.isArray(res.analyteResults) && res.analyteResults.length) ? res.analyteResults : [res];
  if (analyteList.length > 1) {
    // Prepare clean template before duplicating
    try {
      await call(SHEETS, 'update_spreadsheet', {
        spreadsheetId,
        requests: [{ unmergeCells: { range: { sheetId: disoSheetId, startRowIndex: 20, endRowIndex: 180, startColumnIndex: 0, endColumnIndex: 10 } } }]
      });
    } catch {}
    await call(SHEETS, 'batch_update_values', {
      spreadsheetId,
      data: [{ range: `${quoteTab(disoTitle)}!A21:I160`, values: Array.from({ length: 140 }, () => ['', '', '', '', '', '', '', '', '']) }]
    });

    const dupTabs = [{ title: disoTitle, sheetId: disoSheetId, ar: analyteList[0] }];
    for (let i = 1; i < analyteList.length; i++) {
      const ar = analyteList[i];
      const newTitle = sanitizeSheetTabName(`Disolusi - ${ar.analyteName}`);
      const dupRes = await call(SHEETS, 'update_spreadsheet', {
        spreadsheetId,
        requests: [{ duplicateSheet: { sourceSheetId: disoSheetId, insertSheetIndex: i, newSheetName: newTitle } }]
      });
      let newSid = dupRes?.replies?.[0]?.duplicateSheet?.properties?.sheetId;
      if (newSid == null) {
        const sp2 = await call(SHEETS, 'get_spreadsheet', { spreadsheetId, fields: ['sheets.properties(sheetId,title)'] });
        const found = (sp2?.sheets || []).find(s => s.properties.title === newTitle);
        newSid = found?.properties?.sheetId;
      }
      dupTabs.push({ title: newTitle, sheetId: newSid ?? disoSheetId, ar });
    }
    for (let i = 0; i < dupTabs.length; i++) {
      const dt = dupTabs[i];
      await populateSingleDisolusiTab(spreadsheetId, dt.sheetId, dt.title, dt.ar, res, p, diss, sheetLocale, (!opts.isNewCopy && i === 0) ? sheets : null);
    }
    return { tabTitle: dupTabs.map(d => d.title).join(', '), created: createdDiso, spreadsheetTitle: sp?.properties?.title || '' };
  }

  await populateSingleDisolusiTab(spreadsheetId, disoSheetId, disoTitle, analyteList[0], res, p, diss, sheetLocale, opts.isNewCopy ? null : sheets);
  return { tabTitle: disoTitle, created: createdDiso, spreadsheetTitle: sp?.properties?.title || '' };
}

function setExportProgressUI(pct, label, show = true) {
  const wrap = $('#exportProgressWrap');
  const bar = $('#exportProgressBar');
  const lbl = $('#exportProgressLabel');
  const pctEl = $('#exportProgressPct');
  if (wrap) wrap.style.display = show ? 'block' : 'none';
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  if (lbl) lbl.textContent = label || '';
  if (pctEl) pctEl.textContent = `${Math.round(pct)}%`;
}

async function executeSheetsExport(mode) {
  const res = computeAssayResults();
  const p = S.params || createBlankParams();
  if (S.busy) return;
  S.busy = true;
  setExportProgressUI(15, 'Menyiapkan data Disolusi…', true);
  log('Memulai ekspor laporan Disolusi ke Google Sheets…', 'i');
  try {
    let targetId = '';
    let docUrl = '';
    let docTitle = '';
    if (mode === 'existing') {
      const inp = ($('#existingSheetInput')?.value || '').trim();
      const extracted = typeof extractSheetId === 'function' ? extractSheetId(inp) : '';
      const m = inp.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
      targetId = extracted || (m ? m[1] : inp);
      if (!targetId) throw new Error('Tempel link atau ID Spreadsheet tujuan terlebih dahulu.');
      if ((typeof MASTER_TEMPLATE_IDS !== 'undefined' && MASTER_TEMPLATE_IDS.has(targetId))
        || (typeof READONLY_SHEET_IDS !== 'undefined' && READONLY_SHEET_IDS.has(targetId))
        || (typeof isStdDbId === 'function' && isStdDbId(targetId))) {
        throw new Error('DITOLAK: Spreadsheet Master Template dan Database RS/WS dilindungi dari penulisan langsung. Gunakan Opsi 1 atau tempelkan file salinan milik produk.');
      }
      markCreated(targetId);
      assertWritable(targetId);
      setExportProgressUI(50, 'Menulis data & rumus Disolusi ke tab…', true);
      const out = await populateMasterKadarTab(targetId, res, { isNewCopy: false });
      docUrl = `https://docs.google.com/spreadsheets/d/${targetId}/edit`;
      docTitle = `Pembaruan ${out.tabTitle} — ${out.spreadsheetTitle || p.sampleName || 'Laporan Produk'}`;
      S.exportedSheets = (S.exportedSheets || []).filter(it => it && it.id !== targetId);
      S.exportedSheets.unshift({ id: targetId, title: docTitle, url: docUrl, at: new Date().toISOString(), ts: Date.now() });
      lsSet('andev_diss_sheets', JSON.stringify(S.exportedSheets.slice(0, 20)));
      log(out.created
        ? `Berhasil! Tab "${out.tabTitle}" ditambahkan dari Master Template & diperbarui!`
        : `Berhasil memperbarui tab "${out.tabTitle}" dan "Cover"!`, 'o');
    } else {
      assertTemplate(CONFIG.masterTemplate);
      docTitle = `Laporan Disolusi - ${p.sampleName || 'Produk'}${p.sampleBatch ? ' (' + p.sampleBatch + ')' : ''}`;
      setExportProgressUI(35, 'Menyalin Master Template ke Drive…', true);
      const cp = await call(DRIVE, 'copy_file', {
        fileId: CONFIG.masterTemplate,
        title: docTitle,
        parentId: S.outputFolderId || CONFIG.outputFolder
      });
      targetId = cp.id;
      markCreated(targetId);
      setExportProgressUI(70, 'Mengisi data, rumus kumulatif & evaluasi USP <711>…', true);
      await populateMasterKadarTab(targetId, res, { isNewCopy: true });
      docUrl = `https://docs.google.com/spreadsheets/d/${targetId}/edit`;
      S.exportedSheets = (S.exportedSheets || []).filter(it => it && it.id !== targetId);
      S.exportedSheets.unshift({ id: targetId, title: docTitle, url: docUrl, at: new Date().toISOString(), ts: Date.now() });
      lsSet('andev_diss_sheets', JSON.stringify(S.exportedSheets.slice(0, 20)));
      log(`Spreadsheet baru berhasil dibuat: ${docTitle}`, 'o');
    }

    setExportProgressUI(100, 'Ekspor selesai!', true);
    if (typeof renderExportedList === 'function') {
      renderExportedList();
    } else {
      const outBox = $('#sendOut');
      if (outBox && docUrl) {
        outBox.prepend(
          h('div', { class: 'p5-result-item banner ok', style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap' },
            h('div', null,
              h('strong', null, `✓ ${docTitle}`),
              h('div', { class: 'small muted' }, 'Tab Disolusi berhasil disinkronkan')
            ),
            h('a', { href: docUrl, target: '_blank', rel: 'noopener', class: 'btn primary small' }, 'Buka Google Sheet ↗')
          )
        );
      }
    }
  } catch (err) {
    const msg = typeof errMsg === 'function' ? errMsg(err) : (err?.message || String(err));
    if (typeof updateExportProgress === 'function') updateExportProgress(100, `GAGAL: ${msg}`, true);
    else setExportProgressUI(0, `Gagal ekspor: ${msg}`, true);
    log(`GAGAL ekspor: ${msg}`, 'e');
    if (typeof askNotice === 'function') await askNotice(msg, 'Ekspor Google Sheets Gagal');
  } finally {
    S.busy = false;
    renderSend();
  }
}

// ==================== SESSION JSON SAVE / LOAD ====================
function saveSessionJson() {
  const payload = {
    module: 'dissolution',
    version: APP_VERSION,
    savedAt: new Date().toISOString(),
    params: S.params,
    stdParams: S.stdParams,
    pointParams: S.pointParams,
    groupMeta: S.groupMeta,
    groupNameOverrides: S.groupNameOverrides,
    groupStdMap: S.groupStdMap,
    vierordtFileRole: S.vierordtFileRole,
    rowEdits: S.rowEdits,
    manualUksRows: S.manualUksRows,
    customGroups: S.customGroups,
    sessionAiNameMap: S.sessionAiNameMap,
    files: (S.files || []).map(f => ({ name: f.name, kind: f.kind, rows: f.rows, parsed: f.parsed, map: f.map, meta: f.meta }))
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Sesi_Disolusi_${(S.params?.sampleName || 'Produk').replace(/[^A-Za-z0-9_-]+/g, '_')}.json`;
  a.click();
}

async function loadSessionJson(fileList) {
  const f = fileList && fileList[0];
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    if (obj.params) { S.params = { ...createBlankParams(), ...obj.params }; ensureDissCfg(S.params); }
    if (obj.stdParams) S.stdParams = obj.stdParams;
    if (obj.pointParams) S.pointParams = obj.pointParams;
    if (obj.groupMeta) S.groupMeta = obj.groupMeta;
    if (obj.groupNameOverrides) S.groupNameOverrides = obj.groupNameOverrides;
    if (obj.groupStdMap) S.groupStdMap = obj.groupStdMap;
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
