# tests/e2e/helpers

Funções utilitárias compartilhadas entre specs.

- `selectors.ts` — `testId()`, `waitStable()`, `firstVisible()`.

Adicione aqui apenas funções estáveis e amplamente reutilizadas. Lógica
específica de uma feature deve viver no próprio spec ou em uma
"page object" dedicada (`pages/<area>.page.ts`).

Padrão Page Object recomendado quando a feature ficar grande:

```ts
// pages/login.page.ts
import { Page } from '@playwright/test';
export class LoginPage {
  constructor(private page: Page) {}
  goto = () => this.page.goto('/login');
  fill = (u: string, p: string) =>
    this.page.getByTestId('email').fill(u).then(() =>
    this.page.getByTestId('password').fill(p));
  submit = () => this.page.getByTestId('submit').click();
}
```
