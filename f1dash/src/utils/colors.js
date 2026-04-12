export const teamColors = {
  alpine: '#ff87bc',
  'aston martin': '#00665f',
  ferrari: '#e8002d',
  haas: '#b6babd',
  mclaren: '#ff8000',
  mercedes: '#27f4d2',
  rb: '#364aa9',
  'red bull': '#0600ef',
  sauber: '#00e700',
  williams: '#00a0dd'
};

export const getTeamColor = (teamName) => {
  if (!teamName) return '#ffffff';
  const lower = teamName.toLowerCase();
  
  if (lower.includes('red bull')) return teamColors['red bull'];
  if (lower.includes('rb') || lower.includes('racing bulls')) return teamColors['rb'];
  if (lower.includes('mercedes')) return teamColors['mercedes'];
  if (lower.includes('ferrari')) return teamColors['ferrari'];
  if (lower.includes('mclaren')) return teamColors['mclaren'];
  if (lower.includes('aston martin')) return teamColors['aston martin'];
  if (lower.includes('alpine')) return teamColors['alpine'];
  if (lower.includes('williams')) return teamColors['williams'];
  if (lower.includes('haas')) return teamColors['haas'];
  if (lower.includes('sauber') || lower.includes('alfa romeo')) return teamColors['sauber'];
  
  return '#ffffff';
};
