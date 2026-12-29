// Catálogo e treinos iniciais. Edite aqui para mudar o padrão do app.
// yt = código do vídeo no YouTube (o que vem depois de "watch?v=").
const REPS = [8, 10, 12, 15, 20];
const DESCANSOS = [0, 30, 45, 60, 90, 120, 180];
const GRUPOS = ['Pernas', 'Abdômen', 'Costas', 'Peito', 'Ombro', 'Bíceps', 'Tríceps', 'Outro'];

const EXERCICIOS = [
  { id: 'hack', nome: 'Agachamento hack', grupo: 'Pernas', yt: '4w8gEJq8eAA' },
  { id: 'agacho', nome: 'Agachamento livre', grupo: 'Pernas', yt: 'X-xhu-WD2Zg' },
  { id: 'agachocorpo', nome: 'Agachamento com peso do corpo', grupo: 'Pernas', yt: 'oM4dQnw2r44' },
  { id: 'leg45', nome: 'Leg press 45', grupo: 'Pernas', yt: 'dqqu74zI9RE' },
  { id: 'extensora', nome: 'Cadeira extensora', grupo: 'Pernas', yt: 'I_s_nJzuIt0' },
  { id: 'terra', nome: 'Levantamento terra', grupo: 'Pernas', yt: 'yXJl2cw4_VM' },
  { id: 'abrefecha', nome: 'Cadeira abdutora e adutora (abre e fecha)', grupo: 'Pernas', yt: 'CKm0qteJX4w' },
  { id: 'abdutora', nome: 'Cadeira abdutora', grupo: 'Pernas', yt: 'Rg25JFpGLGg' },
  { id: 'panturrilha', nome: 'Panturrilha em pé', grupo: 'Pernas', yt: 'SsNlVHY15Xs' },
  { id: 'tabata', nome: 'Abdominal tabata', grupo: 'Abdômen', yt: 'gjOFf8vzjPo', tabata: true },
  { id: 'puxada', nome: 'Puxada alta', grupo: 'Costas', yt: 'ZmQAx6HS5wM' },
  { id: 'remadabaixa', nome: 'Remada baixa', grupo: 'Costas', yt: 'KuQ1dIEfDIk' },
  { id: 'remadasup', nome: 'Remada supinada', grupo: 'Costas', yt: 'UNTmHu6zctU' },
  { id: 'pulldown', nome: 'Pulldown', grupo: 'Costas', yt: '4LYh0MWwl6s' },
  { id: 'peckinv', nome: 'Peck deck invertido', grupo: 'Costas', yt: 'gJcZ_TVk2Sk' },
  { id: 'supino', nome: 'Supino reto', grupo: 'Peito', yt: 'jquULgHfNh8' },
  { id: 'supinohalt', nome: 'Supino reto com halteres', grupo: 'Peito', yt: 'ml0Ag7qrx_A' },
  { id: 'inclinado', nome: 'Supino inclinado com halteres', grupo: 'Peito', yt: '55mogK2xZn0' },
  { id: 'crucifixo', nome: 'Crucifixo', grupo: 'Peito', yt: 'DqL31nkLyRQ' },
  { id: 'voador', nome: 'Voador (crossover polia alta)', grupo: 'Peito', yt: 't7cZ8wHd62k' },
  { id: 'frontal', nome: 'Elevação frontal', grupo: 'Ombro', yt: 'Y7JQRa8HdIY' },
  { id: 'lateral', nome: 'Elevação lateral', grupo: 'Ombro', yt: 'G41Kt1Qepxk' },
  { id: 'rosca', nome: 'Rosca W ou direta', grupo: 'Bíceps', yt: '6nX2_zUwHhY' },
  { id: 'concentrado', nome: 'Bíceps concentrado', grupo: 'Bíceps', yt: '_xt1dox3d7Y' },
  { id: 'tribarra', nome: 'Tríceps barra', grupo: 'Tríceps', yt: 'razyuzW3PCg' }
];

// Vídeos de aquecimento da planilha
const AQUECIMENTO = {
  inferiores: { nome: 'Aquecimento de inferiores', yt: 'sBJK1MU1JGg' },
  superiores: { nome: 'Aquecimento de superiores', yt: 'M8goKw7_-tU' },
  corrida: { nome: 'Aquecimento dinâmico', yt: 'n3oSXWHxRZc' }
};

// [exercício, repetições de cada série, descanso em segundos]
const Q = [15, 15, 15, 15], PIRAMIDE = [15, 12, 10, 8];
const COSTAS_TRICEPS = [['puxada', Q, 120], ['remadabaixa', Q, 90], ['pulldown', Q, 90], ['peckinv', Q, 45], ['tribarra', Q, 45]];
const TREINOS_PADRAO = [
  { id: 'A', sigla: 'A', cor: 'vermelha', foco: 'Pernas e abdômen', aquec: 'inferiores',
    itens: [['hack', Q, 60], ['leg45', Q, 45], ['extensora', Q, 45], ['terra', PIRAMIDE, 120], ['panturrilha', Q, 45], ['tabata', [15, 15], 180]] },
  { id: 'B', sigla: 'B', cor: 'azul', foco: 'Costas e tríceps', aquec: 'superiores', itens: COSTAS_TRICEPS },
  { id: 'C', sigla: 'C', cor: 'amarela', foco: 'Peito, ombro e bíceps', aquec: 'superiores',
    itens: [['supino', PIRAMIDE, 120], ['inclinado', Q, 90], ['crucifixo', Q, 90], ['frontal', Q, 90], ['lateral', Q, 90], ['rosca', Q, 90]] },
  { id: 'D', sigla: 'D', cor: 'verde', foco: 'Costas e tríceps', aquec: 'superiores', itens: COSTAS_TRICEPS },
  { id: 'E', sigla: 'E', cor: 'grafite', foco: 'Pernas e abdômen', aquec: 'inferiores',
    itens: [['extensora', Q, 45], ['terra', PIRAMIDE, 120], ['abrefecha', Q, 45], ['panturrilha', Q, 45], ['tabata', [15, 15], 180]] }
];

// Corrida: 5 min leve + 7x (corre / caminha) + 5 min leve
const CORRIDAS = [
  { id: 'ter', dia: 'Terça', nome: 'Intervalado 1:3', corre: 30, anda: 90, voltas: 7, yt: 'l458UMWaUZY' },
  { id: 'qui', dia: 'Quinta', nome: 'Intervalado 1:2', corre: 45, anda: 90, voltas: 7, yt: 'PMMe4m4A7jI' },
  { id: 'sab', dia: 'Sábado', nome: 'Intervalado 1:1', corre: 60, anda: 60, voltas: 7, yt: 'XXKGgbXsSYk' }
];
