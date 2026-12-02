# Voya

O **Voya** é uma aplicação web de exploração de destinos criada para ajudar pessoas a conhecer países e cidades e a começar a planejar uma viagem. A experiência combina um globo interativo com informações sobre o destino, clima e atalhos para pesquisas externas de voos e hospedagens.

## Para que serve

Com o Voya, a pessoa pode:

- Explorar o mundo em um globo 3D e selecionar países.
- Pesquisar países, cidades e regiões pelo nome.
- Consultar uma visão geral do destino, fotos, comidas típicas, curiosidades e pontos turísticos.
- Ver as condições atuais e a previsão do tempo para datas disponíveis, considerando o fuso horário do destino.
- Salvar destinos neste navegador para acessá-los depois.
- Procurar aeroportos próximos e abrir buscas de voos. A localização do dispositivo é opcional; também é possível informar uma cidade ou país manualmente.
- Abrir sites externos de hospedagem para pesquisar aluguéis no destino selecionado.
- Criar uma conta local para acessar a experiência e ver o apelido na saudação.

Algumas opções do menu, como o comparador de viagem e “Surpreenda-me”, ainda estão em desenvolvimento.

## Como foi construído

O projeto usa **Next.js com React**. A interface e as rotas de API fazem parte da mesma aplicação:

- **Interface:** componentes React em `src/components/`, com a página principal em `src/app/page.js`. O estilo usa Tailwind CSS, e os ícones vêm do Lucide.
- **Globo 3D:** `react-globe.gl` e Three.js exibem o planeta, os países e os rótulos. Os dados geográficos ficam em `public/dados/`; texturas e outros recursos visuais ficam em `public/globo/`.
- **Rotas de API:** `src/app/api/busca/route.js` pesquisa países e cidades; `src/app/api/local/route.js` reúne conteúdo de destino e dados meteorológicos.
- **Autenticação local:** `src/lib/autenticacao-local.js` guarda as contas no `localStorage` do navegador e a sessão no `sessionStorage`.
- **Integrações externas:** o projeto consulta Open-Meteo para geocodificação e clima, Wikipédia/Wikidata/Wikimedia para conteúdo, OpenStreetMap para identificar a cidade de uma localização autorizada, e provedores externos para mapas, voos e hospedagens.

### Observação sobre contas e dados

O cadastro atual é um **protótipo local**, não um sistema de autenticação com servidor e banco de dados. Contas e destinos salvos ficam no navegador usado para acessar o site e não são sincronizados entre dispositivos. O acesso à localização depende da permissão do navegador e pode não estar disponível em todos os dispositivos.

Os links de voos e hospedagens abrem serviços de terceiros. O Voya não emite passagens, não confirma disponibilidade e não realiza reservas.

## Executar localmente

É necessário ter Node.js e npm instalados.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## Verificações

```bash
npm run lint
npm run build
```

## Tecnologias principais

- Next.js
- React
- Tailwind CSS
- `react-globe.gl` e Three.js
- Lucide React
- Open-Meteo, Wikipédia, Wikidata, Wikimedia Commons e OpenStreetMap
