import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { TBody, Table, Td, Th, THead, Tr } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

import { InteractiveDemos } from './InteractiveDemos';

/**
 * Página temporária para visualizar os componentes UI base.
 * Vai sair quando o /signup real estiver pronto.
 */
export default function StyleguidePage() {
  return (
    <main className="min-h-screen px-6 py-16 max-w-3xl mx-auto">
      <header className="mb-12">
        <p className="font-mono text-sm text-ink-muted mb-2">
          /styleguide · dev
        </p>
        <h1 className="font-display text-4xl text-primary mb-2">
          Prumo Design System
        </h1>
        <p className="font-sans text-ink-secondary">
          Componentes base. Paleta verde musgo · creme · dourado. Fontes
          Playfair Display, DM Sans, DM Mono.
        </p>
      </header>

      {/* Botões */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Botões</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="primary">Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="danger">Destrutivo</Button>
          <Button variant="ghost">Ghost</Button>
          <Button loading>Carregando…</Button>
          <Button disabled>Desabilitado</Button>
        </div>
        <div className="flex flex-wrap gap-3 items-center mt-4">
          <Button size="sm">Pequeno</Button>
          <Button size="md">Médio</Button>
          <Button size="lg">Grande</Button>
        </div>
      </section>

      {/* Formulário */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Formulário</h2>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Exemplo de campo</CardTitle>
            <CardDescription>
              Input com label, hint e mensagem de erro.
            </CardDescription>
          </CardHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="email-ok">E-mail</Label>
              <Input
                id="email-ok"
                type="email"
                placeholder="voce@empresa.com.br"
                defaultValue="ana@construtora.com.br"
              />
            </div>
            <div>
              <Label htmlFor="email-err">E-mail com erro</Label>
              <Input
                id="email-err"
                type="email"
                placeholder="voce@empresa.com.br"
                defaultValue="email-invalido"
                error
                aria-describedby="email-err-msg"
              />
              <FormError id="email-err-msg">
                Informe um e-mail válido (ex.: voce@empresa.com.br).
              </FormError>
            </div>
            <div>
              <Label htmlFor="senha">Senha</Label>
              <Input id="senha" type="password" placeholder="mín 8 caracteres" />
            </div>
          </div>
        </Card>
      </section>

      {/* Tipografia */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Tipografia</h2>
        <div className="space-y-3">
          <p className="font-display text-4xl text-ink">Playfair · 36 / display</p>
          <p className="font-display text-2xl text-ink">Playfair · 24 / display</p>
          <p className="font-sans text-base text-ink">
            DM Sans · 16 / corpo de texto principal da interface.
          </p>
          <p className="font-sans text-sm text-ink-secondary">
            DM Sans · 14 secondary · texto de apoio.
          </p>
          <p className="font-sans text-xs text-ink-muted">
            DM Sans · 12 muted · labels e hints.
          </p>
          <p className="font-mono text-sm text-ink">
            DM Mono · 14 · 1.234,56 · 99,8% · 2026-05-23
          </p>
        </div>
      </section>

      {/* Cores */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Paleta</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Swatch name="primary" className="bg-primary text-ink-on-dark" />
          <Swatch name="primary-hover" className="bg-primary-hover text-ink-on-dark" />
          <Swatch name="primary-light" className="bg-primary-light text-ink-on-dark" />
          <Swatch name="accent" className="bg-accent text-ink-on-dark" />
          <Swatch name="accent-light" className="bg-accent-light text-ink" />
          <Swatch name="surface" className="bg-surface text-ink border" />
          <Swatch name="surface-card" className="bg-surface-card text-ink border" />
          <Swatch name="surface-sidebar" className="bg-surface-sidebar text-ink-on-dark" />
          <Swatch name="danger" className="bg-danger text-ink-on-dark" />
          <Swatch name="warning" className="bg-warning text-ink" />
          <Swatch name="success" className="bg-success text-ink-on-dark" />
          <Swatch name="info" className="bg-info text-ink-on-dark" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <Swatch name="plan-free" className="bg-plan-free text-ink-on-dark" />
          <Swatch name="plan-starter" className="bg-plan-starter text-ink-on-dark" />
          <Swatch name="plan-silver" className="bg-plan-silver text-ink-on-dark" />
          <Swatch name="plan-gold" className="bg-plan-gold text-ink" />
        </div>
      </section>

      {/* Badges */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">neutro</Badge>
          <Badge variant="success">sucesso</Badge>
          <Badge variant="warning">atenção</Badge>
          <Badge variant="danger">erro</Badge>
          <Badge variant="info">info</Badge>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <Badge variant="free">free</Badge>
          <Badge variant="starter">starter</Badge>
          <Badge variant="silver">silver</Badge>
          <Badge variant="gold">gold</Badge>
        </div>
      </section>

      {/* Select + Textarea + Hint */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Campos extras</h2>
        <Card className="max-w-md">
          <div className="space-y-4">
            <div>
              <Label htmlFor="unit-demo">Unidade</Label>
              <Select id="unit-demo" defaultValue="m2">
                <option value="m2">m² — metro quadrado</option>
                <option value="m3">m³ — metro cúbico</option>
                <option value="un">un — unidade</option>
                <option value="kg">kg — quilograma</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="desc-demo">
                <Hint text="Descrição que aparece no orçamento e no pacote de serviço.">
                  Descrição
                </Hint>
              </Label>
              <Textarea
                id="desc-demo"
                placeholder="Descrição livre da atividade…"
              />
            </div>
          </div>
        </Card>
      </section>

      {/* Tabela */}
      <section className="mb-12">
        <h2 className="font-display text-2xl text-ink mb-4">Tabela</h2>
        <Card className="p-0 overflow-hidden">
          <Table>
            <THead>
              <Tr>
                <Th>Código</Th>
                <Th>Nome</Th>
                <Th>Categoria</Th>
                <Th>Status</Th>
              </Tr>
            </THead>
            <TBody>
              <Tr>
                <Td className="font-mono">PIN-101</Td>
                <Td>Pintura interna</Td>
                <Td>Pintura</Td>
                <Td>
                  <Badge variant="success">ativa</Badge>
                </Td>
              </Tr>
              <Tr>
                <Td className="font-mono">CON-202</Td>
                <Td>Contrapiso</Td>
                <Td>Contrapiso</Td>
                <Td>
                  <Badge variant="neutral">inativa</Badge>
                </Td>
              </Tr>
            </TBody>
          </Table>
        </Card>
      </section>

      <InteractiveDemos />
    </main>
  );
}

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div
      className={`h-16 rounded flex items-end px-3 py-2 text-xs font-mono ${className}`}
    >
      {name}
    </div>
  );
}
