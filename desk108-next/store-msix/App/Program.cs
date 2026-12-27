using System.Drawing;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Windows.Forms;

namespace Desk108.Store;
internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new Workspace());
    }
}
internal sealed class Workspace : Form
{
    private const string SheetHost = "sheetmind.desk108.example";
    private const string DocHost = "docmind.desk108.example";
    private const string SheetHome = "https://" + SheetHost + "/index.html";
    private const string DocHome = "https://" + DocHost + "/docmind.html";
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    private readonly Label status = new() { Text = "Starting local workspace…", Dock = DockStyle.Bottom, Height = 28, TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(10,0,0,0) };
    private readonly FlowLayoutPanel apps = new() { Dock=DockStyle.Top, Height=54, BackColor=Color.FromArgb(240,245,251), WrapContents=false, Padding=new Padding(8,4,4,2) };
    private readonly Button sheetButton = new() { Text="SheetMind AI", AutoSize=true, Height=44, FlatStyle=FlatStyle.Flat, TextImageRelation=TextImageRelation.ImageBeforeText, Enabled=false };
    private readonly Button docButton = new() { Text="DocMind AI", AutoSize=true, Height=44, FlatStyle=FlatStyle.Flat, TextImageRelation=TextImageRelation.ImageBeforeText, Enabled=false };
    public Workspace()
    {
        Text = "Desk 108 — SheetMind AI";
        Width = 1500; Height = 960; MinimumSize = new Size(850,600);
        BackColor = Color.White;
        apps.Controls.Add(new Label {Text="Desk 108", AutoSize=false, Width=112, Height=40, TextAlign=ContentAlignment.MiddleCenter, Font=new Font("Segoe UI",14,FontStyle.Bold), ForeColor=Color.FromArgb(22,57,112)});
        apps.Controls.Add(sheetButton); apps.Controls.Add(docButton);
        LoadIcon(sheetButton,"SheetMind.ico"); LoadIcon(docButton,"DocMind.ico");
        sheetButton.Click += (_, _) => SwitchTo(SheetHome);
        docButton.Click += (_, _) => SwitchTo(DocHome);
        Controls.Add(web); Controls.Add(status); Controls.Add(apps);
        Shown += async (_, _) => await StartAsync();
    }
    private static void LoadIcon(Button button,string name)
    {
        try { using var icon = new Icon(Path.Combine(AppContext.BaseDirectory,"Icons",name),new Size(32,32)); button.Image=icon.ToBitmap(); }
        catch (Exception) { /* A missing icon must not prevent launching the editor. */ }
    }
    private static bool IsHome(string uri) => String.Equals(uri,SheetHome,StringComparison.Ordinal)||String.Equals(uri,DocHome,StringComparison.Ordinal);
    private static bool LocalWebResource(string input)
    {
        if (input.StartsWith("blob:https://" + SheetHost + "/", StringComparison.Ordinal)||input.StartsWith("blob:https://" + DocHost + "/", StringComparison.Ordinal)) return true;
        if (input.StartsWith("data:", StringComparison.Ordinal)) return true;
        return IsHome(input);
    }
    private void SwitchTo(string home)
    {
        var core=web.CoreWebView2;
        if(core is null || !IsHome(home)) return;
        if(String.Equals(core.Source,home,StringComparison.Ordinal)) return;
        core.Navigate(home);
    }
    private async Task StartAsync()
    {
        try
        {
            string htmlFolder = Path.Combine(AppContext.BaseDirectory,"Web");
            if (!File.Exists(Path.Combine(htmlFolder,"index.html"))||!File.Exists(Path.Combine(htmlFolder,"docmind.html"))) throw new FileNotFoundException("Bundled workspace missing.");
            // Preserve the previous SheetMind origin and profile so its local workbooks remain available.
            string local = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MailMindAI","Desk108StorePreview","WebView2");
            Directory.CreateDirectory(local);
            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: local);
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultScriptDialogsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.SetVirtualHostNameToFolderMapping(SheetHost,htmlFolder,CoreWebView2HostResourceAccessKind.DenyCors);
            core.SetVirtualHostNameToFolderMapping(DocHost,htmlFolder,CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting += (_, e) => { if (!IsHome(e.Uri)) e.Cancel=true; };
            core.FrameNavigationStarting += (_, e) => e.Cancel=true;
            core.NewWindowRequested += (_,e) => e.Handled=true;
            core.PermissionRequested += (_,e) => e.State=CoreWebView2PermissionState.Deny;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_,e) => {
                if (!LocalWebResource(e.Request.Uri))
                    e.Response=env.CreateWebResourceResponse(null,403,"Blocked","Content-Type: text/plain");
            };
            core.DownloadStarting += (_,e) => {
                var ext=Path.GetExtension(e.ResultFilePath);
                if (!new[]{".sheetmind",".xlsx",".csv",".docmind",".docx",".txt",".html"}.Contains(ext,StringComparer.OrdinalIgnoreCase)) { e.Cancel=true; return; }
                // Standard download controls let the user choose the destination.
            };
            core.NavigationCompleted += (_,e) => {
                if(!e.IsSuccess){status.Text="Could not open the bundled workspace.";return;}
                bool doc=String.Equals(core.Source,DocHome,StringComparison.Ordinal);
                Text="Desk 108 — "+(doc?"DocMind AI":"SheetMind AI");
                sheetButton.BackColor=doc?Color.White:Color.FromArgb(213,234,253);
                docButton.BackColor=doc?Color.FromArgb(213,234,253):Color.White;
                status.Text="Offline workspace • Export important documents and workbooks before uninstalling or resetting.";
            };
            sheetButton.Enabled=true; docButton.Enabled=true;
            core.Navigate(SheetHome);
        }
        catch (Exception)
        {
            status.Text="Startup failed. Check that the Microsoft Edge WebView2 Runtime is installed.";
            MessageBox.Show(this,"Desk 108 could not initialize the local workspace. Check the WebView2 Runtime or contact support@mailmindai.online.","Desk 108",MessageBoxButtons.OK,MessageBoxIcon.Error);
        }
    }
}
