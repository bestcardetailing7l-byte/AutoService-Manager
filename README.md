# AutoService Manager Pro

Sistema completo de gestão de serviços e comissionamento automotivo.
Desenvolvido com Node.js, Express, SQLite, React, Vite e Zustand.

## 🚀 Como instalar e rodar o projeto

Este sistema foi preparado para rodar perfeitamente "offline" (em rede local) tanto em sistemas operativos **Mac** quanto **Windows**. 
Como o arquivo de banco de dados (`database.sqlite`) está sendo ignorado intencionalmente pelo GitHub, ao instalar em um computador novo, o sistema criará um banco de dados totalmente limpo e zerado para aquele computador.

Siga os passos abaixo, dependendo do seu sistema operacional.

---

### 🍎 Para computadores Mac (Apple)

**1. Instalação (Apenas na primeira vez):**
Abra o **Terminal** e execute os seguintes comandos:
```bash
# Clone o repositório
git clone https://github.com/bestcardetailing7l-byte/AutoService-Manager.git

# Entre na pasta do projeto
cd AutoService-Manager

# Instale todas as dependências do sistema
npm install
```

**2. Como iniciar o sistema pro dia a dia:**
Para ligar o sistema, você pode simplesmente dar dois cliques no arquivo **`iniciar.command`** que está na pasta principal do projeto. 
Ele abrirá o terminal automaticamente, inciará o backend e o frontend simultaneamente, e a página do sistema se abrirá no seu navegador.

*(Nota: Se o Mac acusar falta de permissão na primeira vez que tentar abrir o `iniciar.command`, abra o terminal na pasta e rode `chmod +x iniciar.command`).*

---

### 🪟 Para computadores Windows

**1. Requisitos Prévios:**
Certifique-se de ter o **[Node.js](https://nodejs.org/)** e o **Git** instalados no seu computador.

**2. Instalação (Apenas na primeira vez):**
Abra o **Prompt de Comando (CMD)** ou **PowerShell** na pasta onde deseja salvar o programa e rode:
```cmd
:: Clone o repositório
git clone https://github.com/bestcardetailing7l-byte/AutoService-Manager.git

:: Entre na pasta do projeto
cd AutoService-Manager

:: Instale todas as dependências do sistema
npm install
```

**3. Como iniciar o sistema pro dia a dia:**
Para ligar o sistema todos os dias, basta dar dois cliques rápidos no arquivo **`iniciar.bat`** (com o ícone de engrenagem) que está dentro da pasta do projeto. 
Ele vai abrir uma tela preta carregando os serviços e o seu navegador vai abrir o painel automaticamente. 

---

## 💾 Sobre os Dados (Backup e Independência)
- Este sistema salva tudo num arquivo local chamado `database.sqlite` (que só aparece depois que você liga o sistema pela primeira vez).
- Ele é independente. O que você cadastrar no computador do caixa *A* não vai pro caixa *B* magicamente a menos que você copie esse arquivo de um PC para o outro num pen drive.
- Se quiser fazer **backup** dos seus cadastros (clientes, vendas, comissões, serviços), basta copiar o arquivo `database.sqlite` para um local seguro.
