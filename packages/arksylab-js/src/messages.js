// messages.js - the user-facing message catalog, arkmap-js LOCALES
// pattern: English-first, Polish opt-in per call, no global state.
// Polish texts are pure ASCII by design - the game world and this
// repository both use no diacritics (LINE-FORMATS sec. 3).

export const LOCALES = Object.freeze(['en', 'pl']);

export function resolveLocale(locale) {
  return locale === 'pl' ? 'pl' : 'en';
}

export const MESSAGES = {
  en: {
    'help.short':
      'Unknown /arksylab command. See /arksylab help.',
    'help.full':
      'ArkSylab - syllabic speech camouflage.\n' +
      '\n' +
      'Sending:\n' +
      '  as <command> <content>    open mode (PLAINTEXT - a disguise, not a cipher)\n' +
      '  ash <command> <content>   keyed mode (ChaCha20-Poly1305, shared passphrase)\n' +
      '  commands: {carriers}\n' +
      '\n' +
      'Plugin commands:\n' +
      '  /arksylab pass <pass>            set the passphrase (session memory only)\n' +
      '  /arksylab pass reset             clear the passphrase\n' +
      '  /arksylab dialect auto           dialect from the character race (GMCP)\n' +
      '  /arksylab dialect <name>         human|elven|gnomish|dwarven|half-elven|ogrish|halfling|mutant\n' +
      '  /arksylab colors                 list colors\n' +
      '  /arksylab colors open|keyed      opens the color picker\n' +
      '  /arksylab colors open|keyed <#rrggbb>   sets the color directly\n' +
      '  /arksylab colors reset           back to the defaults\n' +
      '  /arksylab status                 state\n' +
      '  /arksylab help                   this text',
    'pass.set':
      'Passphrase set (session memory only).',
    'pass.reset':
      'Passphrase cleared.',
    'status.passSet': 'set',
    'status.passUnset': 'not set',
    'dialect.set':
      'Dialect set to {dialect}.',
    'dialect.auto':
      'Dialect follows the character race: {dialect}.',
    'dialect.fallback':
      'Auto dialect unavailable; fallback: {dialect}.',
    'error.unknownDialect':
      'Unknown dialect. Valid: {valid}',
    'colors.list':
      'Colors - open: {open}, keyed: {keyed}',
    'colors.set':
      'Color set ({which}): {color}',
    'colors.reset':
      'Colors reset to defaults.',
    'error.unknownColorName':
      'Unknown color target {which}. Valid: {valid}',
    'error.badColorHex':
      'Malformed color {color}; expected #rrggbb.',
    'error.unknownCarrier':
      'Unknown speaking command {token}. Valid: {valid}',
    'error.overLimit':
      'Content too long for {mode} mode: {actual} bytes, limit {max}.',
    'error.recipientNotFound':
      "No being matching '{recipient}' here.",
    'error.keyedNeedsPassphrase':
      'Keyed mode needs a passphrase: /arksylab pass <pass>',
    'status.line':
      'Passphrase: {passState}; dialect: {dialect}; colors: open {open}, keyed {keyed}',
  },
  pl: {
    'help.short':
      'Nieznana komenda /arksylab. Zobacz /arksylab pomoc.',
    'help.full':
      'ArkSylab - sylabowy kamuflaz mowy.\n' +
      '\n' +
      'Wysylka:\n' +
      '  as <komenda> <tresc>    tryb jawny (JAWNY TEKST - kamuflaz, nie szyfr)\n' +
      '  ash <komenda> <tresc>   tryb haslowy (ChaCha20-Poly1305, wspolne haslo)\n' +
      '  komendy: {carriers}\n' +
      '\n' +
      'Komendy pluginu:\n' +
      '  /arksylab haslo <haslo>          ustawia haslo (tylko pamiec sesji)\n' +
      '  /arksylab haslo reset            czysci haslo\n' +
      '  /arksylab dialekt auto           dialekt z rasy postaci (GMCP)\n' +
      '  /arksylab dialekt <nazwa>        czlowiek|elf|gnom|krasnolud|polelf|ogr|halfling|mutant\n' +
      '  /arksylab kolory                 lista kolorow\n' +
      '  /arksylab kolory otwarte|haslowe     otwiera picker kolorow\n' +
      '  /arksylab kolory otwarte|haslowe <#rrggbb>   ustawia kolor wprost\n' +
      '  /arksylab kolory reset           przywrocenie wartosci domyslnych\n' +
      '  /arksylab status                 stan\n' +
      '  /arksylab pomoc                  ten tekst',
    'pass.set':
      'Ustawiono haslo (tylko pamiec sesji).',
    'pass.reset':
      'Wyczyszczono haslo.',
    'status.passSet': 'ustawione',
    'status.passUnset': 'brak',
    'dialect.set':
      'Ustawiono dialekt: {dialect}.',
    'dialect.auto':
      'Dialekt z rasy postaci: {dialect}.',
    'dialect.fallback':
      'Auto dialekt niedostepne; fallback: {dialect}.',
    'error.unknownDialect':
      'Nieznany dialekt. Dostepne: {valid}',
    'colors.list':
      'Kolory - jawny: {open}, haslowy: {keyed}',
    'colors.set':
      'Ustawiono kolor ({which}): {color}',
    'colors.reset':
      'Przywrocono domyslne kolory.',
    'error.unknownColorName':
      'Nieznany cel koloru {which}. Dostepne: {valid}',
    'error.badColorHex':
      'Nieprawidlowy kolor {color}; oczekiwano #rrggbb.',
    'error.unknownCarrier':
      'Nieznana komenda mowy {token}. Dostepne: {valid}',
    'error.overLimit':
      'Za dluga tresc w trybie {mode}: {actual} bajtow, limit {max}.',
    'error.recipientNotFound':
      "Brak istoty pasujacej do '{recipient}' w tym miejscu.",
    'error.keyedNeedsPassphrase':
      'Tryb haslowy wymaga hasla: /arksylab haslo <haslo>',
    'status.line':
      'Haslo: {passState}; dialekt: {dialect}; kolory: jawny {open}, haslowy {keyed}',
  },
};

// key -> text; {param} substitution. Polish falls back to English for
// a missing key; a missing English key is a programmer error and
// throws.
export function translate(key, params = {}, locale) {
  const loc = resolveLocale(locale);
  let text = MESSAGES[loc][key];
  if (text === undefined) {
    if (loc === 'pl') {
      text = MESSAGES.en[key];
      if (text === undefined) return null;
    } else {
      throw new Error(`unknown message key: ${key}`);
    }
  }
  return text.replace(/\{(\w+)\}/g, (m, name) =>
    (params[name] !== undefined ? String(params[name]) : m));
}

// CLDR plural rules for the two supported locales; forms are
// [one, other] for en and [one, few, many] for pl.
export function plural(locale, n, forms) {
  if (resolveLocale(locale) === 'en') {
    return n === 1 ? forms[0] : forms[1];
  }
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
