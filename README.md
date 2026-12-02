# Printroom

Painel web responsivo para cadastrar, consultar, editar e excluir impressoras. Construído com Next.js, React, Tailwind CSS e componentes shadcn/ui. Os dados são persistidos no MockAPI.

## Recurso MockAPI

O recurso `impressoras` usa os campos:

| Campo | Tipo | Observação |
| --- | --- | --- |
| `id` | string | Gerado pelo MockAPI |
| `marca` | string | Marca do equipamento |
| `modelo` | string | Modelo do equipamento |

O endpoint atualmente configurado é `https://6b109c2b1d9340df4e95d0a8.mockapi.io/impressoras`. Para apontar para outro projeto/recurso, defina `NEXT_PUBLIC_API_URL`.

## Executar localmente

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Publicação na Vercel

Importe o repositório `gustavogenangello-dev/impressoras` na Vercel. O framework Next.js é detectado automaticamente. Se usar um endpoint MockAPI diferente, adicione `NEXT_PUBLIC_API_URL` às variáveis de ambiente de Production, Preview e Development antes de publicar.

## Verificação

```bash
npm run lint
npm run build
```
