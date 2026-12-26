// Comprueba que las reglas del juego dan lo mismo que el banco en cada escena
// y que ningún cruce se bloquea. Uso: node tools/prueba_juego.js
const {JUEGO, ESC} = require('../juego.js');
let mal = 0;
for (const e of ESC) {
  const {yo, otros} = JUEGO.montar(e), todos = [yo, ...otros];
  const cedo = otros.map((o, i) => JUEGO.cede(yo, o, e.pp) ? i : -1).filter(i => i >= 0);
  let ok = JSON.stringify(cedo) === JSON.stringify(e.c);
  // orden de paso: alguien tiene que poder salir siempre
  let quedan = todos.slice(), orden = [];
  while (quedan.length) {
    const s = quedan.find(a => !quedan.some(b => b !== a && JUEGO.cede(a, b, e.pp)));
    if (!s) { ok = false; orden.push('BLOQUEO'); break; }
    orden.push(s.yo ? 'TÚ' : s.t + ' ' + s.c); quedan = quedan.filter(x => x !== s);
  }
  if (!ok) mal++;
  console.log(ok ? '✅' : '❌', e.id, orden.join(' → '), otros.map(o => JUEGO.cede(yo, o, e.pp) || ('él:' + (JUEGO.cede(o, yo, e.pp) || 'no se cruzan'))).join(', '));
}
console.log(mal ? mal + ' MAL' : 'Todo coincide con el banco: ' + ESC.length + ' cruces');
