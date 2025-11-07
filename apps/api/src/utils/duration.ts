const TIME_UNITS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000
};

export const parseDurationToMs = (input: string): number => {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('Duración inválida');

  const match = trimmed.match(/^(\d+)(ms|s|m|h|d)$/i);
  if (!match) {
    throw new Error(`Formato de duración no soportado: ${input}`);
  }

  const [, value, unit] = match;
  const numeric = Number(value);
  const multiplier = TIME_UNITS[unit.toLowerCase()];

  if (!multiplier) throw new Error(`Unidad de duración no soportada: ${unit}`);

  return numeric * multiplier;
};
