{
  description = "MokaTaps — Open-source cross-platform Pomodoro desktop cat companion";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
        nativeBuildInputs = with pkgs; [
          pkg-config
          rustc
          cargo
          rustfmt
          clippy
          wrapGAppsHook3
          makeWrapper
          nodejs
        ];
        buildInputs = with pkgs; [
          gtk3
          webkitgtk_4_1
          libayatana-appindicator
          gtk-layer-shell
          openssl
          librsvg
          alsa-lib
          libx11
          libxtst
          libxi
          glib
          gdk-pixbuf
          cairo
          pango
          atk
          libsoup_3
          gst_all_1.gstreamer
          gst_all_1.gst-plugins-base
          gst_all_1.gst-plugins-good
          gst_all_1.gst-plugins-bad
        ];
        runtimeLibs = pkgs.lib.makeLibraryPath [
          pkgs.gtk-layer-shell
          pkgs.libayatana-appindicator
          pkgs.libx11
          pkgs.libxtst
          pkgs.libxi
          pkgs.alsa-lib
          pkgs.webkitgtk_4_1
          pkgs.gtk3
        ];
      in {
        devShells.default = pkgs.mkShell {
          inherit nativeBuildInputs buildInputs;
          LD_LIBRARY_PATH = runtimeLibs;
          GIO_EXTRA_MODULES = "${pkgs.glib-networking}/lib/gio/modules";
          GST_PLUGIN_SYSTEM_PATH_1_0 = "${pkgs.gst_all_1.gstreamer.out}/lib/gstreamer-1.0:${pkgs.gst_all_1.gst-plugins-base.out}/lib/gstreamer-1.0:${pkgs.gst_all_1.gst-plugins-good.out}/lib/gstreamer-1.0:${pkgs.gst_all_1.gst-plugins-bad.out}/lib/gstreamer-1.0";
        };

        packages.default = pkgs.rustPlatform.buildRustPackage {
          pname = "mokataps";
          version = "1.6.2";
          src = ./.;
          cargoRoot = "src-tauri";
          buildAndTestSubdir = "src-tauri";
          cargoLock.lockFile = ./src-tauri/Cargo.lock;
          inherit nativeBuildInputs buildInputs;
          postInstall = ''
            wrapProgram $out/bin/mokataps \
              --prefix LD_LIBRARY_PATH : "${runtimeLibs}" \
              --prefix PATH : "${pkgs.lib.makeBinPath [ pkgs.xdotool pkgs.wtype pkgs.ydotool ]}"
          '';
        };
      });
}
