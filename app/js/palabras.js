// Frase del día (RF-08): lista local, así funciona sin señal. Cambia una vez por día.
const FRASES = [
  ['Você tem um nome ou posso te chamar de ‘meu amor’?', '¿Tenés nombre o te puedo decir «mi amor»?'],
  ['Você só fala ou também beija?', '¿Solo hablás o también besás?'],
  ['Me faça outra caipirinha e dê o seu número para o meu amigo', 'Haceme otra caipirinha y dale tu número a mi amigo'],
  ['Minha amiga disse que quer dormir com você', 'Mi amiga dice que quiere dormir con vos'],
  ['Um beijo da minha amiga por uma caipirinha', 'Un beso de mi amiga por una caipirinha'],
  ['Você quer tomar um café ou uma caipirinha?', '¿Querés tomar un café o una caipirinha?'],
  ['Eu te apresento a minha amiga e te troco ela por uma caipirinha', 'Te presento a mi amiga: te la cambio por una caipirinha'],
  ['Minha amiga disse que você é lindo, eu só estou traduzindo.', 'Mi amiga dice que sos lindo, yo solo traduzco.'],
  ['Minha amiga quer saber se você beija tão bem quanto fala', 'Mi amiga quiere saber si besás tan bien como hablás'],
  ['Você acredita em amor à primeira vista ou preciso passar de novo?', '¿Creés en el amor a primera vista o tengo que pasar de nuevo?'],
  ['Você é sempre bonito assim ou hoje está se esforçando?', '¿Siempre sos así de lindo o hoy te estás esforzando?'],
  ['Não falo muito português, mas posso demonstrar com beijos.', 'No hablo mucho portugués, pero lo puedo demostrar con besos.'],
  ['Meu amor tem gosto de limão e cachaça.', 'Mi amor tiene gusto a limón y cachaça.'],
  ['Hoje eu só tenho três objetivos: praia, caipirinha e repetir.', 'Hoy solo tengo tres objetivos: playa, caipirinha y repetir.'],
];

/** La frase de una fecha 'YYYY-MM-DD': siempre la misma para todas ese día. */
export function fraseDelDia(iso) {
  const dia = Math.floor(Date.parse(iso + 'T00:00:00Z') / 86400000);
  const [frase, significado] = FRASES[((dia % FRASES.length) + FRASES.length) % FRASES.length];
  return { frase, significado };
}
