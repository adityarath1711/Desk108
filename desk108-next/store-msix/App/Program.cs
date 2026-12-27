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
    private const string Host = "sheetmind.desk108.example";
    private const string Home = "https://sheetmind.desk108.example/index.html";
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    private readonly Label status = new() { Text = "Starting local workspace…", Dock = DockStyle.Bottom, Height = 28, TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(10,0,0,0) };
    public Workspace()
    {
        Text = "Desk 108 — SheetMind AI";
        Width = 1440; Height = 900; MinimumSize = new Size(850,600);
        BackColor = Color.White; Controls.Add(web); Controls.Add(status);
        Shown += async (_, _) => await StartAsync();
    }
    private static bool LocalWebResource(string input)
    {
        if (input.StartsWith("blob:https://" + Host + "/", StringComparison.Ordinal)) return true;
        if (input.StartsWith("data:", StringComparison.Ordinal)) return true;
        return Uri.TryCreate(input, UriKind.Absolute, out var u) && u.Scheme == "https" && u.Host == Host && u.IsDefaultPort && string.IsNullOrEmpty(u.UserInfo);
    }
    private async Task StartAsync()
    {
        try
        {
            string htmlFolder = Path.Combine(AppContext.BaseDirectory,"Web");
            if (!File.Exists(Path.Combine(htmlFolder,"index.html"))) throw new FileNotFoundException("Bundled workspace missing.");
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
            core.SetVirtualHostNameToFolderMapping(Host,htmlFolder,CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting += (_, e) => { if (!String.Equals(e.Uri,Home,StringComparison.Ordinal)) e.Cancel=true; };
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
                if (!new[]{".sheetmind",".xlsx",".csv"}.Contains(ext,StringComparer.OrdinalIgnoreCase)) { e.Cancel=true; return; }
                // User retains control of the standard WebView2 download UI.
            };
            core.NavigationCompleted += (_,e) => status.Text=e.IsSuccess ? "Offline workspace • Export important workbooks before uninstalling or resetting." : "Could not open the bundled workspace.";
            core.Navigate(Home);
        }
        catch (Exception)
        {
            status.Text="Startup failed. Check that the Microsoft Edge WebView2 Runtime is installed.";
            MessageBox.Show(this,"Desk 108 could not initialize the local workspace. Check the WebView2 Runtime or contact support@mailmindai.online.","Desk 108",MessageBoxButtons.OK,MessageBoxIcon.Error);
        }
    }
}
