fn main() {
    println!("cargo:rerun-if-changed=CoreSpeech.cs");
    if cfg!(target_os = "windows") {
        let root = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap());
        let compiler = root.join(r"Microsoft.NET\Framework64\v4.0.30319\csc.exe");
        let speech=root.join(r"Microsoft.NET\assembly\GAC_MSIL\System.Speech\v4.0_4.0.0.0__31bf3856ad364e35\System.Speech.dll");
        std::fs::create_dir_all("gen").unwrap();
        let status = std::process::Command::new(compiler)
            .args([
                "/nologo",
                "/target:exe",
                "/optimize+",
                "/out:gen/CoreSpeech.exe",
                "/reference:System.Web.Extensions.dll",
            ])
            .arg(format!("/reference:{}", speech.display()))
            .arg("CoreSpeech.cs")
            .status()
            .unwrap();
        assert!(status.success(), "Windows speech bridge failed to compile");
    }
    tauri_build::build()
}
