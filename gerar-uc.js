#!/usr/bin/env node
/**
 * Gerador de Número de Instalação (UC) — Padrão ANEEL
 *
 * Uso:
 *   node gerar-uc.js <distribuidora> [sequencial]
 *   node gerar-uc.js --lista
 *   node gerar-uc.js --validar <numero>
 *   node gerar-uc.js <distribuidora> [sequencial] --validar
 *
 * Exemplos:
 *   node gerar-uc.js EDP_SP                       → gera sequencial aleatório para EDP SP
 *   node gerar-uc.js EDP_ES 0000057553            → gera com sequencial fixo para EDP ES
 *   node gerar-uc.js 4 0000057553                 → gera usando código numérico da distribuidora (EDP SP = 4)
 *   node gerar-uc.js --validar 000057553500400    → valida se o número é válido
 *   node gerar-uc.js --lista                      → lista todas as distribuidoras com seus códigos
 *
 * Regras implementadas (fonte: InstalacaoClienteBLL.cs + EnumeratorBLL.cs — develop):
 *   - 15 dígitos numéricos totais
 *   - Posições 0–9  : sequencial (10 dígitos)
 *   - Posições 10–12: código da distribuidora (3 dígitos, zero-padded)
 *   - Posições 13–14: dígitos verificadores DV (MOD 11, 2 dígitos)
 *   - DV calculado por CalcularDigitosVerificadores:
 *       n2 = CalcularDvMod11(base13)
 *       n1 = CalcularDvMod11(base13[1..12] + n2)
 *       DV = "${n2}${n1}"
 *   - CalcularDvMod11: pesos [10,9,8,7,6,5,4,3,2,1,10,9,8],
 *       resto = soma % 11; DV = (resto===0||resto===1) ? 0 : 11-resto
 */

"use strict";

// ─── Enum: NumeroIdentificacaoDistribuidoraAneelEnum (EnumeratorBLL.cs:1653) ──
// Código numérico conforme o valor do enum C#
const DISTRIBUIDORAS = {
  RGE_SUL: 1,
  AMAZONAS_ENERGIA: 2,
  ENEL_RJ: 3,
  EDP_SP: 4,
  RORAIMA_ENERGIA: 5,
  ESS: 6,
  CEA: 7,
  EQUATORIAL_AL: 8,
  NEOENERGIA_BRASILIA: 9,
  CEEE_D: 10,
  CELESC_DIS: 11,
  ENEL_GO: 12,
  EQUATORIAL_PA: 13,
  CELPE: 14,
  ETO: 15,
  EQUATORIAL_MA: 16,
  EMT: 17,
  CEMIG_D: 18,
  EQUATORIAL_PI: 19,
  ERO: 20,
  CHESP: 23,
  CPFL_SANTA_CRUZ: 24,
  COCEL: 27,
  COELBA: 28,
  ENEL_CE: 29,
  COOPERALIANCA: 30,
  COPEL_DIS: 31,
  COSERN: 32,
  CPFL_PAULISTA: 35,
  CPFL_PIRATININGA: 36,
  DEMEI: 38,
  DMED: 39,
  EFLJC: 43,
  EFLUL: 44,
  ELEKTRO: 45,
  EAC: 46,
  ELETROCAR: 47,
  ENEL_SP: 48,
  ELFSM: 49,
  EMR: 50,
  EMS: 51,
  EPB: 53,
  EDP_ES: 54,
  ESE: 55,
  FORCEL: 56,
  HIDROPAN: 57,
  DCELT: 58,
  LIGHT: 59,
  MUXENERGIA: 60,
  SULGIPE: 62,
  UHENPAL: 63,
  CEREJ: 64,
  CERAL: 65,
  COORSEL: 66,
  CERBRANORTE: 67,
  CERACA: 68,
  CERPALO: 69,
  CERGRAL: 70,
  CERSUL: 72,
  COOPERA: 73,
  COOPERMILA: 74,
  CERGAL: 75,
  CERTAJA: 76,
  CERAL_DIS: 77,
  CERRP: 78,
  CERNHE: 79,
  CERES: 80,
  CERCOS: 81,
  CETRIL: 82,
  CERPRO: 83,
  CERMC: 84,
  CERIS: 85,
  CERIPA: 86,
  CERIM: 87,
  CEDRI: 88,
  CEDRAP: 89,
  CEPRAG: 90,
  CERGAPA: 91,
  CERILUZ: 92,
  CERMISSOES: 93,
  CERMOFUL: 94,
  CERTEL: 95,
  CERTREL: 96,
  COOPERCOCAL: 97,
  COOPERLUZ: 98,
  COPREL: 99,
  CRELUZ_D: 100,
  CRERAL: 101,
  CEJAMA: 102,
  CASTRO_DIS: 103,
  CEGERO: 104,
  CELETRO: 105,
  CEMIRIM: 106,
  CERAL_ARARUAMA: 107,
  CERCI: 108,
  CERFOX: 109,
  CERSAD: 110,
  CERTHIL: 111,
  CERVAM: 112,
  CODESAM: 113,
  COOPERNORTE: 114,
  COOPERSUL: 115,
  COOPERZEM: 116,
};

// Descrições amigáveis (do [Description] em EnumeratorBLL.cs)
const DESCRICOES = {
  RGE_SUL: "RGE (RGE SUL)",
  AMAZONAS_ENERGIA: "AmE (Amazonas Energia)",
  ENEL_RJ: "ENEL RJ",
  EDP_SP: "EDP SP",
  RORAIMA_ENERGIA: "Roraima Energia",
  ESS: "ESS",
  CEA: "CEA",
  EQUATORIAL_AL: "Equatorial AL (CEAL)",
  NEOENERGIA_BRASILIA: "Neoenergia Brasília (CEB-DIS)",
  CEEE_D: "CEEE-D",
  CELESC_DIS: "CELESC-DIS",
  ENEL_GO: "ENEL GO (CELG-D)",
  EQUATORIAL_PA: "Equatorial PA (CELPA)",
  CELPE: "CELPE",
  ETO: "ETO",
  EQUATORIAL_MA: "Equatorial MA (CEMAR)",
  EMT: "EMT",
  CEMIG_D: "CEMIG-D",
  EQUATORIAL_PI: "Equatorial PI (CEPISA)",
  ERO: "ERO (CERON)",
  CHESP: "CHESP",
  CPFL_SANTA_CRUZ: "CPFL Santa Cruz (Jaguari)",
  COCEL: "COCEL",
  COELBA: "COELBA",
  ENEL_CE: "ENEL CE",
  COOPERALIANCA: "COOPERALIANÇA",
  COPEL_DIS: "COPEL-DIS",
  COSERN: "COSERN",
  CPFL_PAULISTA: "CPFL Paulista",
  CPFL_PIRATININGA: "CPFL Piratininga",
  DEMEI: "DEMEI",
  DMED: "DMED",
  EFLJC: "EFLJC",
  EFLUL: "EFLUL",
  ELEKTRO: "ELEKTRO",
  EAC: "EAC (ELETROACRE)",
  ELETROCAR: "ELETROCAR",
  ENEL_SP: "ENEL SP (ELETROPAULO)",
  ELFSM: "ELFSM",
  EMR: "EMR (EMG + ENF)",
  EMS: "EMS",
  EPB: "EPB (EPB + EBO)",
  EDP_ES: "EDP ES",
  ESE: "ESE",
  FORCEL: "FORCEL",
  HIDROPAN: "HIDROPAN",
  DCELT: "DCELT (IENERGIA)",
  LIGHT: "LIGHT",
  MUXENERGIA: "MUXENERGIA",
  SULGIPE: "SULGIPE",
  UHENPAL: "UHENPAL",
  CEREJ: "CEREJ",
  CERAL: "CERAL",
  COORSEL: "COORSEL",
  CERBRANORTE: "CERBRANORTE",
  CERACA: "CERAÇÁ",
  CERPALO: "CERPALO",
  CERGRAL: "CERGRAL",
  CERSUL: "CERSUL",
  COOPERA: "COOPERA",
  COOPERMILA: "COOPERMILA",
  CERGAL: "CERGAL",
  CERTAJA: "CERTAJA",
  CERAL_DIS: "CERAL DIS",
  CERRP: "CERRP",
  CERNHE: "CERNHE",
  CERES: "CERES",
  CERCOS: "CERCOS",
  CETRIL: "CETRIL",
  CERPRO: "CERPRO",
  CERMC: "CERMC",
  CERIS: "CERIS",
  CERIPA: "CERIPA",
  CERIM: "CERIM",
  CEDRI: "CEDRI",
  CEDRAP: "CEDRAP",
  CEPRAG: "CEPRAG",
  CERGAPA: "CERGAPA",
  CERILUZ: "CERILUZ",
  CERMISSOES: "CERMISSÕES",
  CERMOFUL: "CERMOFUL",
  CERTEL: "CERTEL",
  CERTREL: "CERTREL",
  COOPERCOCAL: "COOPERCOCAL",
  COOPERLUZ: "COOPERLUZ",
  COPREL: "COPREL",
  CRELUZ_D: "CRELUZ-D",
  CRERAL: "CRERAL",
  CEJAMA: "CEJAMA",
  CASTRO_DIS: "CASTRO-DIS",
  CEGERO: "CEGERO",
  CELETRO: "CELETRO",
  CEMIRIM: "CEMIRIM",
  CERAL_ARARUAMA: "CERAL ARARUAMA",
  CERCI: "CERCI",
  CERFOX: "CERFOX",
  CERSAD: "CERSAD",
  CERTHIL: "CERTHIL",
  CERVAM: "CERVAM",
  CODESAM: "CODESAM",
  COOPERNORTE: "COOPERNORTE",
  COOPERSUL: "COOPERSUL",
  COOPERZEM: "COOPERZEM",
};

// ─── Algoritmo (espelho de InstalacaoClienteBLL.cs:3105-3103) ─────────────────

/**
 * CalcularDvMod11 — espelho exato de InstalacaoClienteBLL.cs:3105
 * Recebe string de 13 dígitos. Pesos [10,9,8,7,6,5,4,3,2,1,10,9,8].
 * Retorna 0 se resto 0 ou 1; caso contrário 11-resto.
 */
function calcularDvMod11(valores13) {
  const pesos = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 10, 9, 8];
  let soma = 0;
  for (let i = 0; i < 13; i++) {
    soma += parseInt(valores13[i], 10) * pesos[i];
  }
  const resto = soma % 11;
  return resto === 0 || resto === 1 ? 0 : 11 - resto;
}

/**
 * CalcularDigitosVerificadores — espelho de InstalacaoClienteBLL.cs:3097
 * Recebe base de 13 dígitos (sequencial 10 + código distribuidora 3).
 * Retorna string de 2 dígitos: "${n2}${n1}".
 */
function calcularDigitosVerificadores(base13) {
  const n2 = calcularDvMod11(base13);
  const baseParaN1 = base13.substring(1) + n2.toString();
  const n1 = calcularDvMod11(baseParaN1);
  return `${n2}${n1}`;
}

/**
 * Gera um número de UC válido.
 * @param {number} codigoDistrib  — valor numérico do enum (ex: 4 para EDP_SP)
 * @param {string} [sequencial]   — 10 dígitos; se omitido, gera aleatório
 * @returns {string} 15 dígitos
 */
function gerarNumeroUC(codigoDistrib, sequencial) {
  if (sequencial === undefined || sequencial === null) {
    // Gera sequencial aleatório de 10 dígitos
    sequencial = Math.floor(Math.random() * 1e10)
      .toString()
      .padStart(10, "0");
  }

  sequencial = sequencial.toString().padStart(10, "0");

  if (sequencial.length !== 10) {
    throw new Error(
      `Sequencial deve ter exatamente 10 dígitos (recebido: "${sequencial}" com ${sequencial.length} dígitos).`
    );
  }

  if (!/^\d{10}$/.test(sequencial)) {
    throw new Error(
      `Sequencial deve conter apenas dígitos numéricos (recebido: "${sequencial}").`
    );
  }

  const codigoStr = codigoDistrib.toString().padStart(3, "0");
  const base13 = sequencial + codigoStr;
  const dv = calcularDigitosVerificadores(base13);
  return base13 + dv; // 15 dígitos
}

/**
 * Valida um número de UC.
 * @param {string} numero         — 15 dígitos
 * @param {number} [codigoDistrib] — se informado, valida também o código da distribuidora
 * @returns {{ valido: boolean, motivo: string, distribuidora?: string }}
 */
function validarNumeroUC(numero, codigoDistrib) {
  if (!numero || typeof numero !== "string") {
    return { valido: false, motivo: "Número não informado." };
  }

  if (numero.length !== 15) {
    return {
      valido: false,
      motivo: `Deve ter exatamente 15 dígitos (recebido: ${numero.length}).`,
    };
  }

  if (!/^\d{15}$/.test(numero)) {
    return { valido: false, motivo: "Deve conter apenas dígitos numéricos." };
  }

  const sequencial = numero.substring(0, 10);
  const codigoNoNumero = numero.substring(10, 13);
  const dvInformado = numero.substring(13, 15);
  const base13 = sequencial + codigoNoNumero;
  const dvCalculado = calcularDigitosVerificadores(base13);

  if (dvInformado !== dvCalculado) {
    return {
      valido: false,
      motivo: `Dígitos verificadores inválidos (informado: ${dvInformado}, calculado: ${dvCalculado}).`,
    };
  }

  // Identifica a distribuidora pelo código no número
  const codigoInt = parseInt(codigoNoNumero, 10);
  const nomeDistrib = Object.keys(DISTRIBUIDORAS).find(
    (k) => DISTRIBUIDORAS[k] === codigoInt
  );

  if (codigoDistrib !== undefined) {
    const codigoEsperado = codigoDistrib.toString().padStart(3, "0");
    if (codigoNoNumero !== codigoEsperado) {
      return {
        valido: false,
        motivo: `Código da distribuidora no número (${codigoNoNumero}) não corresponde ao esperado (${codigoEsperado}).`,
      };
    }
  }

  return {
    valido: true,
    motivo: "Número válido.",
    distribuidora: nomeDistrib
      ? `${nomeDistrib} — ${DESCRICOES[nomeDistrib]} (código ${codigoInt})`
      : `Código ${codigoInt} (não mapeado nesta ferramenta)`,
  };
}

/**
 * Resolve nome ou número de distribuidora para o código numérico.
 * Aceita: "EDP_SP", "EDP SP", "edp_sp", "4" (string numérica), 4 (número).
 */
function resolverDistribuidora(entrada) {
  if (entrada === undefined || entrada === null) return null;

  // Numérico puro
  const num = parseInt(entrada, 10);
  if (!isNaN(num) && num.toString() === entrada.toString().trim()) {
    const nome = Object.keys(DISTRIBUIDORAS).find(
      (k) => DISTRIBUIDORAS[k] === num
    );
    if (!nome) {
      throw new Error(
        `Código numérico ${num} não encontrado. Use --lista para ver os disponíveis.`
      );
    }
    return { nome, codigo: num };
  }

  // Nome: normaliza para maiúsculo e substitui espaços por _
  const normalizado = entrada.toString().trim().toUpperCase().replace(/\s+/g, "_");
  if (DISTRIBUIDORAS[normalizado] !== undefined) {
    return { nome: normalizado, codigo: DISTRIBUIDORAS[normalizado] };
  }

  // Busca parcial
  const matches = Object.keys(DISTRIBUIDORAS).filter(
    (k) => k.includes(normalizado) || (DESCRICOES[k] || "").toUpperCase().includes(normalizado)
  );
  if (matches.length === 1) {
    return { nome: matches[0], codigo: DISTRIBUIDORAS[matches[0]] };
  }
  if (matches.length > 1) {
    throw new Error(
      `"${entrada}" é ambíguo. Correspondências:\n` +
        matches.map((m) => `  ${m} (${DISTRIBUIDORAS[m]}) — ${DESCRICOES[m]}`).join("\n") +
        "\n\nUse o nome exato ou o código numérico."
    );
  }

  throw new Error(
    `Distribuidora "${entrada}" não encontrada. Use --lista para ver os disponíveis.`
  );
}

// ─── CLI ──────────────────────────────────────────────────────────────────────

function main() {
  const args = process.argv.slice(2);

  // --lista
  if (args.includes("--lista")) {
    console.log("\nDistribuidoras disponíveis (padrão ANEEL):\n");
    console.log(
      "  " +
        "CÓDIGO".padEnd(6) +
        "CHAVE".padEnd(22) +
        "NOME"
    );
    console.log("  " + "-".repeat(60));
    Object.keys(DISTRIBUIDORAS)
      .sort((a, b) => DISTRIBUIDORAS[a] - DISTRIBUIDORAS[b])
      .forEach((k) => {
        console.log(
          "  " +
            DISTRIBUIDORAS[k].toString().padEnd(6) +
            k.padEnd(22) +
            (DESCRICOES[k] || "")
        );
      });
    console.log();
    return;
  }

  // --validar <numero>  (sem distribuidora)
  if (args[0] === "--validar") {
    const numero = args[1];
    if (!numero) {
      console.error("Uso: node gerar-uc.js --validar <numero-15-digitos>");
      process.exit(1);
    }
    const r = validarNumeroUC(numero);
    if (r.valido) {
      console.log(`\n✅ VÁLIDO`);
      console.log(`   Número      : ${numero}`);
      console.log(`   Distribuidora: ${r.distribuidora}`);
    } else {
      console.log(`\n❌ INVÁLIDO — ${r.motivo}`);
    }
    console.log();
    return;
  }

  // <distribuidora> [sequencial] [--validar]
  if (args.length === 0) {
    console.log(
      [
        "",
        "Uso:",
        "  node gerar-uc.js <distribuidora> [sequencial]",
        "  node gerar-uc.js --lista",
        "  node gerar-uc.js --validar <numero>",
        "",
        "Exemplos:",
        "  node gerar-uc.js EDP_SP",
        "  node gerar-uc.js EDP_ES 0000057553",
        "  node gerar-uc.js 4 0000057553",
        "  node gerar-uc.js --validar 000057553500400",
        "  node gerar-uc.js --lista",
        "",
      ].join("\n")
    );
    return;
  }

  // Separa flags de posicionais
  const apenasValidar = args.includes("--validar");
  const posicionais = args.filter((a) => a !== "--validar");

  const entradaDistrib = posicionais[0];
  const entradaSeq = posicionais[1]; // pode ser undefined

  let distrib;
  try {
    distrib = resolverDistribuidora(entradaDistrib);
  } catch (e) {
    console.error(`\nErro: ${e.message}\n`);
    process.exit(1);
  }

  let numero;
  try {
    numero = gerarNumeroUC(distrib.codigo, entradaSeq);
  } catch (e) {
    console.error(`\nErro: ${e.message}\n`);
    process.exit(1);
  }

  console.log(`\n✅ Número de UC gerado:`);
  console.log(`   ${numero}`);
  console.log();
  console.log(`   Distribuidora : ${distrib.nome} — ${DESCRICOES[distrib.nome]} (código ${distrib.codigo})`);
  console.log(`   Sequencial    : ${numero.substring(0, 10)}`);
  console.log(`   Cód. distrib. : ${numero.substring(10, 13)}`);
  console.log(`   Dígitos verif.: ${numero.substring(13, 15)}`);

  if (apenasValidar) {
    console.log();
    const r = validarNumeroUC(numero, distrib.codigo);
    console.log(r.valido ? `   Validação    : ✅ OK` : `   Validação    : ❌ ${r.motivo}`);
  }

  console.log();
}

main();

// ─── Exports (para uso como módulo em outros scripts) ─────────────────────────
module.exports = {
  DISTRIBUIDORAS,
  DESCRICOES,
  calcularDvMod11,
  calcularDigitosVerificadores,
  gerarNumeroUC,
  validarNumeroUC,
  resolverDistribuidora,
};
