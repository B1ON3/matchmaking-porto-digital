import assert from 'node:assert/strict';
import { HttpError } from '../utils/http-error';
import { ladoDoUsuario, montarResumosConversas, validarMatchParaMensagem } from './conversation.service';

assert.throws(
  () => validarMatchParaMensagem(null),
  (erro: unknown) => erro instanceof HttpError && erro.statusCode === 403,
  'mensagem sem match deve ser bloqueada',
);

assert.throws(
  () => validarMatchParaMensagem({ status: 'RECUSADO' }),
  (erro: unknown) => erro instanceof HttpError && erro.statusCode === 403,
  'match recusado nao pode receber novas mensagens',
);

assert.throws(
  () => validarMatchParaMensagem({ status: 'PENDENTE' }),
  (erro: unknown) => erro instanceof HttpError && erro.statusCode === 403,
  'conexao pendente ainda nao permite conversar',
);
assert.doesNotThrow(() => validarMatchParaMensagem({ status: 'ACEITO' }));

const conversa = { senderId: 'remetente', recipientId: 'destinatario' };

assert.equal(ladoDoUsuario(conversa, 'remetente'), 'REMETENTE', 'quem enviou e o remetente');
assert.equal(ladoDoUsuario(conversa, 'destinatario'), 'DESTINATARIO', 'quem recebeu e o destinatario');

assert.throws(
  () => ladoDoUsuario(conversa, 'intruso'),
  (erro: unknown) => erro instanceof HttpError && erro.statusCode === 403,
  'quem nao participa da conversa nao pode mexer na mensagem',
);

const matchSemMensagem = {
  id: 'match-sem-mensagem',
  status: 'ACEITO',
  score: 75,
  reason: 'Interesse em comum',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  startup: {
    userId: 'startup-user',
    user: { id: 'startup-user', name: 'Startup', email: 'startup@example.com' },
  },
  investor: {
    userId: 'investor-user',
    user: { id: 'investor-user', name: 'Investidor', email: 'investidor@example.com' },
  },
};

const resumosSemMensagem = montarResumosConversas('startup-user', [], [matchSemMensagem]);

assert.equal(resumosSemMensagem.length, 1, 'conexao aceita sem mensagens deve aparecer na lista de conversas');
assert.equal(resumosSemMensagem[0].usuario.id, 'investor-user');
assert.equal(resumosSemMensagem[0].ultimaMensagem, null);
assert.equal(resumosSemMensagem[0].match?.id, 'match-sem-mensagem');

const resumosPendentes = montarResumosConversas('startup-user', [], [{ ...matchSemMensagem, status: 'PENDENTE' }]);
const resumosRecusados = montarResumosConversas('startup-user', [], [{ ...matchSemMensagem, status: 'RECUSADO' }]);

assert.equal(resumosPendentes.length, 0, 'match pendente sem mensagens nao deve abrir conversa');
assert.equal(resumosRecusados.length, 0, 'match recusado sem mensagens nao deve abrir conversa');

console.log('conversation.service: todos os testes passaram');
