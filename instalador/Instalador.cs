// O assistente de instalação da NecoWeb. Um exe só, com a extensão dentro (recurso "extensao.zip").
// O Chrome não deixa programa nenhum instalar extensão de fora da loja, então ele copia os arquivos e guia a pessoa.
//
//   NecoWeb-Instalador.exe                instala ou atualiza
//   Desinstalar.exe  (ou /desinstalar)    é o mesmo exe, copiado pra pasta da Neco
//   /silencioso                           sem janela (usado pelos testes)
//
// Compila com o csc do .NET Framework que já vem no Windows, que só entende C# 5. Ver montar.ps1.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

static class Programa {
  [STAThread]
  static int Main(string[] args) {
    bool silencioso = Tem(args, "/silencioso");
    string exe = Path.GetFileName(Application.ExecutablePath);
    bool tirar = Tem(args, "/desinstalar") || exe.Equals(Lar.NomeDesinstalador, StringComparison.OrdinalIgnoreCase);
    if (silencioso) {
      try {
        if (tirar) { Lar.Desinstalar(); Lar.ApagarSobra(); } else Lar.Instalar();
        return 0;
      } catch (Exception) { return 1; }
    }
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    Application.Run(new Janela(tirar));
    return 0;
  }
  static bool Tem(string[] args, string nome) {
    return Array.Exists(args, a => a.Equals(nome, StringComparison.OrdinalIgnoreCase));
  }
}

// A pasta da Neco e o que o Windows sabe dela. Tudo do usuário: não precisa de administrador.
static class Lar {
  public const string NomeDesinstalador = "Desinstalar.exe";
  const string Chave = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\NecoWeb";

  public static readonly string Base = Path.Combine(Local(), "NecoWeb");
  // O Chrome guarda este caminho (e o id da extensão sai dele): não pode mudar de uma versão pra outra.
  public static readonly string Extensao = Path.Combine(Base, "extensao");
  static readonly string Nova = Path.Combine(Base, "extensao.nova");
  static readonly string Velha = Path.Combine(Base, "extensao.velha");
  static readonly string Desinstalador = Path.Combine(Base, NomeDesinstalador);

  static string Local() {
    string p = Environment.GetEnvironmentVariable("LOCALAPPDATA");
    return string.IsNullOrEmpty(p) ? Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) : p;
  }

  public static string Versao { get { return Assembly.GetExecutingAssembly().GetName().Version.ToString(3); } }
  public static bool Instalada { get { return File.Exists(Path.Combine(Extensao, "manifest.json")); } }

  public static void Instalar() {
    Directory.CreateDirectory(Base);
    Apagar(Nova);
    using (var dados = Recurso("extensao.zip"))
    using (var zip = new ZipArchive(dados, ZipArchiveMode.Read)) zip.ExtractToDirectory(Nova);

    // Se a última troca morreu no meio, a velha é a única cópia: volta pro lugar antes de continuar.
    if (!Directory.Exists(Extensao) && Directory.Exists(Velha)) Directory.Move(Velha, Extensao);
    Apagar(Velha);
    if (Directory.Exists(Extensao)) Directory.Move(Extensao, Velha);
    try { Directory.Move(Nova, Extensao); }
    catch { if (Directory.Exists(Velha)) Directory.Move(Velha, Extensao); throw; }
    try { Apagar(Velha); } catch (IOException) { } catch (UnauthorizedAccessException) { }

    string eu = Application.ExecutablePath;
    if (!eu.Equals(Desinstalador, StringComparison.OrdinalIgnoreCase)) File.Copy(eu, Desinstalador, true);

    using (var k = Registry.CurrentUser.CreateSubKey(Chave)) {
      k.SetValue("DisplayName", "NecoWeb");
      k.SetValue("DisplayVersion", Versao);
      k.SetValue("DisplayIcon", Desinstalador);
      k.SetValue("InstallLocation", Base);
      k.SetValue("UninstallString", "\"" + Desinstalador + "\"");
      k.SetValue("QuietUninstallString", "\"" + Desinstalador + "\" /silencioso");
      k.SetValue("EstimatedSize", (int)(Tamanho(Base) / 1024), RegistryValueKind.DWord);
      k.SetValue("NoModify", 1, RegistryValueKind.DWord);
      k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
    }
  }

  // Só apaga o que o instalador criou. Qualquer outra coisa na pasta fica.
  public static void Desinstalar() {
    Apagar(Extensao);
    Apagar(Nova);
    Apagar(Velha);
    Registry.CurrentUser.DeleteSubKeyTree(Chave, false);
  }

  // Um exe não consegue se apagar rodando: deixa um cmd escondido esperar ele fechar.
  // O caminho vai por variável de ambiente, pra acento e símbolo no nome do usuário não quebrarem o comando.
  public static void ApagarSobra() {
    if (!Directory.Exists(Base)) return;
    var p = new ProcessStartInfo("cmd.exe",
      "/d /v:off /c \"ping -n 3 127.0.0.1 >nul & del /q \"%NECO_EXE%\" & rmdir \"%NECO_BASE%\"\"");
    p.UseShellExecute = false;
    p.CreateNoWindow = true;
    p.WorkingDirectory = Path.GetTempPath();
    p.EnvironmentVariables["NECO_EXE"] = Desinstalador;
    p.EnvironmentVariables["NECO_BASE"] = Base;
    Process.Start(p);
  }

  public static Stream Recurso(string nome) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(nome); }

  static void Apagar(string pasta) {
    if (!Directory.Exists(pasta)) return;
    foreach (string f in Directory.GetFiles(pasta, "*", SearchOption.AllDirectories)) File.SetAttributes(f, FileAttributes.Normal);
    Directory.Delete(pasta, true);
  }

  static long Tamanho(string pasta) {
    long t = 0;
    foreach (string f in Directory.GetFiles(pasta, "*", SearchOption.AllDirectories)) t += new FileInfo(f).Length;
    return t;
  }
}

static class Chrome {
  public const string Endereco = "chrome://extensions";

  public static string Achar() {
    const string chave = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe";
    foreach (var raiz in new[] { Registry.CurrentUser, Registry.LocalMachine })
      using (var k = raiz.OpenSubKey(chave)) {
        string p = k == null ? null : k.GetValue("") as string;
        if (p != null && File.Exists(p.Trim('"'))) return p.Trim('"');
      }
    return null;
  }

  // O Chrome ignora chrome:// vindo de fora e abre uma guia nova. Por isso o endereço vai copiado.
  public static void Abrir() { Process.Start(new ProcessStartInfo(Achar()) { UseShellExecute = false }); }
}

// A Neco do cabeçalho: uma tira de quadros com fundo transparente, ampliada sem borrar.
class Sprite : Control {
  Image tira; int larg, quadros, i; readonly Timer relogio = new Timer();
  public Sprite() {
    SetStyle(ControlStyles.OptimizedDoubleBuffer | ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint, true);
    TabStop = false;
    relogio.Tick += delegate { i = (i + 1) % quadros; Invalidate(); };
  }
  // Folha de uma linha só, com 2 px entre os quadros.
  public void Por(string nome, int w, int n, int ms) {
    tira = Image.FromStream(Lar.Recurso(nome + ".png"));
    larg = w; quadros = n; i = 0; relogio.Interval = ms;
    relogio.Enabled = SystemInformation.IsMenuAnimationEnabled; // quem desligou as animações no Windows vê ela parada
    Invalidate();
  }
  protected override void OnPaint(PaintEventArgs e) {
    if (tira == null) return;
    int w = larg, z = Math.Max(1, Math.Min(Height / tira.Height, Width / w));
    e.Graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
    e.Graphics.PixelOffsetMode = PixelOffsetMode.Half;
    e.Graphics.DrawImage(tira, new Rectangle((Width - w * z) / 2, Height - tira.Height * z, w * z, tira.Height * z),
      new Rectangle((w + 2) * i, 0, w, tira.Height), GraphicsUnit.Pixel);
  }
  protected override void Dispose(bool sim) { if (sim) relogio.Dispose(); base.Dispose(sim); }
}

class Janela : Form {
  static readonly Color Fundo = Cor("#1c0d1b"), Campo = Cor("#2a1528"), Borda = Cor("#572f55"), Dourado = Cor("#f8d46e"),
    Texto = Cor("#f7eee8"), Texto2 = Cor("#b9b3c9"), Tapete = Cor("#8f1b2a");
  static Color Cor(string h) { return ColorTranslator.FromHtml(h); }

  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int atributo, ref int valor, int tamanho);

  readonly float escala;
  readonly Sprite neco = new Sprite();
  readonly Label humor = new Label();
  readonly Panel meio = new Panel();
  readonly FlowLayoutPanel rodape = new FlowLayoutPanel();
  const int Largura = 600, Margem = 24;
  bool apagarSobra;

  int E(int n) { return (int)Math.Round(n * escala); }

  public Janela(bool tirar) {
    using (var g = CreateGraphics()) escala = g.DpiX / 96f;
    Text = tirar ? "Desinstalar a NecoWeb" : "Instalar a NecoWeb";
    Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    Font = new Font("Segoe UI", 10f);
    BackColor = Fundo; ForeColor = Texto;
    FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
    StartPosition = FormStartPosition.CenterScreen;
    ClientSize = new Size(E(Largura), E(400));

    var topo = new Panel { Size = new Size(E(Largura), E(112)), BackColor = Fundo };
    topo.Controls.Add(new Panel { Bounds = new Rectangle(0, E(102), E(Largura), E(10)), BackColor = Tapete });
    neco.Bounds = new Rectangle(E(Margem), E(12), E(80), E(90));
    topo.Controls.Add(neco);
    topo.Controls.Add(new Label { Text = "NecoWeb", AutoSize = true, Location = new Point(E(116), E(26)),
      ForeColor = Dourado, Font = new Font("Georgia", 21f, FontStyle.Bold) });
    humor.AutoSize = true; humor.Location = new Point(E(120), E(66)); humor.ForeColor = Texto2;
    topo.Controls.Add(humor);
    Controls.Add(topo);

    meio.Location = new Point(E(Margem), E(112 + 20));
    Controls.Add(meio);
    rodape.FlowDirection = FlowDirection.RightToLeft;
    rodape.WrapContents = false;
    Controls.Add(rodape);

    if (tirar) TelaDesinstalar(); else TelaInicio();
  }

  protected override void OnHandleCreated(EventArgs e) {
    base.OnHandleCreated(e);
    int sim = 1;
    try { DwmSetWindowAttribute(Handle, 20, ref sim, 4); } catch (DllNotFoundException) { }
  }

  protected override void OnFormClosed(FormClosedEventArgs e) {
    base.OnFormClosed(e);
    if (apagarSobra) Lar.ApagarSobra();
  }

  // ---- telas ----

  void TelaInicio() {
    bool tem = Lar.Instalada;
    neco.Por("idle", 30, 8, 150);
    Tela(tem ? "Ela já mora aqui. Dá pra atualizar." : "Ela quer morar no seu Chrome. Ninguém convidou.",
      new Control[] {
        Par(tem ? "A versão " + Lar.Versao + " entra no lugar da que está instalada. As opções dela continuam as mesmas."
                : "Primeiro eu copio a Neco para o seu computador. Depois mostro como colocar ela no Chrome: são 4 passos."),
        Par("Ela vai ficar em " + Lar.Extensao, Texto2),
        Chrome.Achar() == null ? Par("Não encontrei o Google Chrome neste computador. Instale o Chrome antes de continuar.", Dourado) : null,
      },
      Botao(tem ? "Atualizar" : "Instalar", true, delegate { Instalar(tem); }),
      Botao("Cancelar", false, delegate { Close(); }));
  }

  void Instalar(bool atualizar) {
    try { Cursor = Cursors.WaitCursor; Lar.Instalar(); }
    catch (Exception erro) {
      TelaErro("Não consegui copiar os arquivos.", erro, delegate { Instalar(atualizar); });
      return;
    } finally { Cursor = Cursors.Default; }
    if (atualizar) TelaAtualizada(); else TelaPassos();
  }

  void TelaPassos() {
    neco.Por("idle", 30, 8, 150);
    Tela("Arquivos copiados. Agora é no Chrome:", new Control[] {
        Passos(
          new Passo("O botão abre o Chrome e copia o endereço. Cole na barra (Ctrl+V) e aperte Enter.", "Abrir o Chrome", AbrirChrome),
          new Passo("Ligue o \"Modo do desenvolvedor\", no canto de cima, à direita.", null, null),
          new Passo("Clique em \"Carregar sem compactação\". Cole o caminho no campo \"Pasta\" e confirme em \"Selecionar pasta\".",
            "Copiar o caminho", delegate(Button b) { Copiar(b, Lar.Extensao); }),
          new Passo("Recarregue as abas que já estavam abertas.", null, null)),
        Par("Não apague nem mova a pasta da Neco: o Chrome lê a extensão de lá. Pra tirar, use \"Aplicativos instalados\" no Windows.", Texto2),
      },
      Botao("Concluir", true, delegate { TelaPronto(); }));
  }

  void TelaAtualizada() {
    neco.Por("idle", 30, 8, 150);
    Tela("Arquivos trocados. Falta o Chrome perceber:", new Control[] {
        Passos(
          new Passo("O botão abre o Chrome e copia o endereço. Cole na barra (Ctrl+V) e aperte Enter.", "Abrir o Chrome", AbrirChrome),
          new Passo("No cartão da NecoWeb, clique na seta de recarregar.", null, null),
          new Passo("Recarregue as abas que já estavam abertas.", null, null)),
      },
      Botao("Concluir", true, delegate { TelaPronto(); }),
      Botao("A NecoWeb não aparece lá", false, delegate { TelaPassos(); }));
  }

  void TelaPronto() {
    neco.Por("victory", 37, 2, 133);
    Tela("Pronto. Agora é com ela.", new Control[] {
        Par("Abra um site qualquer e espere um pouco: ela chega sozinha."),
        Par("Pra deixar ela mais quieta, tirar o som ou bloquear um site, clique no ícone de quebra-cabeça do Chrome e depois em NecoWeb."),
      },
      Botao("Fechar", true, delegate { Close(); }));
  }

  void TelaDesinstalar() {
    neco.Por("idle", 30, 8, 150);
    Tela("Vai mesmo mandar ela embora?", new Control[] {
        Passos(
          new Passo("O botão abre o Chrome e copia o endereço. Cole na barra (Ctrl+V) e aperte Enter.", "Abrir o Chrome", AbrirChrome),
          new Passo("No cartão da NecoWeb, clique em \"Remover\".", null, null),
          new Passo("Volte aqui e clique em \"Desinstalar\".", null, null)),
        Par("Sem os dois primeiros, ela pode continuar na lista de extensões do Chrome.", Texto2),
      },
      Botao("Desinstalar", true, delegate { Desinstalar(); }),
      Botao("Cancelar", false, delegate { Close(); }));
  }

  void Desinstalar() {
    try { Cursor = Cursors.WaitCursor; Lar.Desinstalar(); }
    catch (Exception erro) { TelaErro("Não consegui apagar a pasta da Neco.", erro, delegate { Desinstalar(); }); return; }
    finally { Cursor = Cursors.Default; }
    apagarSobra = true;
    neco.Por("ouch", 37, 1, 1000);
    Tela("Ela foi embora.", new Control[] {
        Par("Os arquivos da NecoWeb foram apagados deste computador."),
        Par("Se ela ainda aparecer em alguma aba, recarregue a aba.", Texto2),
      },
      Botao("Fechar", true, delegate { Close(); }));
  }

  void TelaErro(string oque, Exception erro, EventHandler denovo) {
    neco.Por("ouch", 37, 1, 1000);
    Tela(oque, new Control[] {
        Par("Algum programa pode estar usando os arquivos. Feche o Chrome e as janelas abertas na pasta da Neco e tente de novo."),
        Par(erro.Message, Texto2),
      },
      Botao("Tentar de novo", true, denovo),
      Botao("Fechar", false, delegate { Close(); }));
  }

  // ---- ações dos passos ----

  void AbrirChrome(Button b) {
    if (Chrome.Achar() == null) { b.Text = "Chrome não achado"; return; }
    Copiar(b, Chrome.Endereco);
    try { Chrome.Abrir(); } catch (Exception) { b.Text = "O Chrome não abriu"; }
  }

  void Copiar(Button b, string texto) {
    // Outro programa pode estar segurando a área de transferência: tenta por meio segundo.
    try { Clipboard.SetDataObject(texto, true, 5, 100); b.Text = "Copiado"; }
    catch (ExternalException) { b.Text = "Tente de novo"; }
    string antes = (string)b.Tag;
    var t = new Timer { Interval = 2500 };
    t.Tick += delegate { t.Dispose(); if (!b.IsDisposed) b.Text = antes; };
    t.Start();
  }

  // ---- peças ----

  class Passo {
    public string Texto, Rotulo; public Action<Button> Fazer;
    public Passo(string texto, string rotulo, Action<Button> fazer) { Texto = texto; Rotulo = rotulo; Fazer = fazer; }
  }

  void Tela(string frase, Control[] partes, params Button[] botoes) {
    SuspendLayout();
    humor.Text = frase;
    Limpar(meio); Limpar(rodape);
    int larg = E(Largura - 2 * Margem), y = 0;
    foreach (var c in partes) {
      if (c == null) continue;
      meio.Controls.Add(c);
      c.Location = new Point(0, y);
      y += c.Height + E(14);
    }
    meio.Size = new Size(larg, y);
    foreach (var b in botoes) rodape.Controls.Add(b);
    rodape.Bounds = new Rectangle(E(Margem), meio.Bottom + E(8), larg, E(38));
    ClientSize = new Size(E(Largura), rodape.Bottom + E(20));
    ResumeLayout();
    AcceptButton = botoes[0];
    ActiveControl = botoes[0];
  }

  static void Limpar(Control pai) {
    var velhos = new List<Control>();
    foreach (Control c in pai.Controls) velhos.Add(c);
    pai.Controls.Clear();
    // Não dá pra destruir aqui: a troca de tela acontece dentro do clique de um desses botões.
    if (velhos.Count > 0 && pai.IsHandleCreated) pai.BeginInvoke((Action)delegate { foreach (var c in velhos) c.Dispose(); });
  }

  Label Par(string texto) { return Par(texto, Texto); }
  Label Par(string texto, Color cor) {
    var l = new Label { Text = texto, ForeColor = cor, Font = Font, UseMnemonic = false };
    return Medir(l, Largura - 2 * Margem);
  }
  Label Medir(Label l, int largura) {
    l.Size = new Size(E(largura), l.GetPreferredSize(new Size(E(largura), 0)).Height);
    return l;
  }

  Panel Passos(params Passo[] passos) {
    int total = Largura - 2 * Margem, coluna = 160;
    var p = new Panel { Width = E(total) };
    int y = 0, n = 0;
    foreach (var passo in passos) {
      n++;
      var acao = passo.Fazer;
      var texto = Medir(new Label { Text = passo.Texto, Font = Font, UseMnemonic = false }, total - 34 - (acao == null ? 0 : coluna + 16));
      int alto = Math.Max(texto.Height, acao == null ? 0 : E(32));
      var num = new Label { Text = n.ToString(), ForeColor = Dourado, Font = new Font("Georgia", 14f, FontStyle.Bold), AutoSize = true };
      num.Location = new Point(0, y - E(3));
      texto.Location = new Point(E(34), y);
      p.Controls.Add(texto); p.Controls.Add(num);
      if (acao != null) {
        var b = Botao(passo.Rotulo, false, null);
        b.AutoSize = false;
        b.Bounds = new Rectangle(E(total - coluna), y, E(coluna), E(32));
        b.Click += delegate { acao(b); };
        p.Controls.Add(b);
      }
      y += alto + E(14);
    }
    p.Height = y;
    return p;
  }

  Button Botao(string texto, bool principal, EventHandler clique) {
    var b = new Button {
      Text = texto, Tag = texto, AutoSize = true, Height = E(34), MinimumSize = new Size(E(96), E(34)), FlatStyle = FlatStyle.Flat,
      Padding = new Padding(E(8), 0, E(8), 0), Margin = new Padding(E(8), 0, 0, 0), Cursor = Cursors.Hand, UseMnemonic = false,
      BackColor = principal ? Dourado : Campo, ForeColor = principal ? Fundo : Texto,
      Font = new Font("Segoe UI", 10f, principal ? FontStyle.Bold : FontStyle.Regular),
    };
    b.FlatAppearance.BorderColor = principal ? Dourado : Borda;
    b.FlatAppearance.MouseOverBackColor = principal ? Cor("#ffe596") : Cor("#3b1f39");
    b.FlatAppearance.MouseDownBackColor = principal ? Cor("#e0bb52") : Borda;
    if (clique != null) b.Click += clique;
    return b;
  }
}
