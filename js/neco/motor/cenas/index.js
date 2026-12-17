// Todas as cenas que vêm com o motor. Pra acrescentar: crie o objeto da cena e ponha aqui (ou motor.registrar).
import { espiar, visita, fofoca, pulapula, torcida, danca, saltita, multiplica } from "./chao.js";
import { aviao, arremessada } from "./ar.js";
import { fogareu, boom, patadas, combo, pilar, gigante, duelo } from "./golpes.js";
import { INVOCACOES } from "./invocacoes.js";

export const CENAS = [espiar, visita, fofoca, pulapula, torcida, danca, saltita, multiplica, aviao, arremessada,
  fogareu, boom, patadas, combo, pilar, gigante, duelo, ...INVOCACOES];
