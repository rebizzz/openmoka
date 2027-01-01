{
  description = "OpenMoka - Open-source cross-platform focus cat companion";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
        common = import ./nix/common.nix { inherit pkgs; };
        version = "1.8.0";

        # Fixed-output derivation for reproducible offline frontend bundle builds.
        nodeModules = pkgs.stdenv.mkDerivation {
          pname = "openmoka-node-modules";
          inherit version;
          src = pkgs.lib.fileset.toSource {
            root = ./.;
            fileset = pkgs.lib.fileset.unions [
              ./package.json
              ./bun.lock
            ];
          };
          nativeBuildInputs = [ pkgs.bun pkgs.cacert ];
          dontConfigure = true;
          dontFixup = true;
          buildPhase = ''
            export HOME="$TMPDIR"
            bun install --frozen-lockfile --ignore-scripts --no-progress
          '';
          installPhase = ''
            mkdir -p "$out"
            cp -r node_modules "$out/node_modules"
          '';
          outputHashMode = "recursive";
          outputHashAlgo = "sha256";
          outputHash = "sha256-mU+Nzux6rMX986y6ocGH0Pajzw9HfFoohxmXhPUXVhk=";
        };
      in {
        devShells.default = pkgs.mkShell {
          inherit (common) nativeBuildInputs buildInputs;
          LD_LIBRARY_PATH = common.runtimeLibs;
          GIO_EXTRA_MODULES = common.gioModules;
          GST_PLUGIN_SYSTEM_PATH_1_0 = common.gstPluginsPath;
        };

        packages.default = pkgs.rustPlatform.buildRustPackage {
          pname = "openmoka";
          inherit version;
          src = ./.;
          cargoRoot = "src-tauri";
          buildAndTestSubdir = "src-tauri";
          cargoLock.lockFile = ./src-tauri/Cargo.lock;
          inherit (common) nativeBuildInputs buildInputs;

          preBuild = ''
            export HOME="$TMPDIR"
            mkdir -p node_modules
            ln -s "${nodeModules}/node_modules"/.bin "${nodeModules}/node_modules"/* node_modules/
            bun run build
            test -f dist/index.html
          '';

          postInstall = ''
            install -Dm644 packaging/openmoka.desktop "$out/share/applications/openmoka.desktop"
            install -Dm644 packaging/org.openmoka.desktop.metainfo.xml "$out/share/metainfo/org.openmoka.desktop.metainfo.xml"
            install -Dm644 src-tauri/icons/openmoka.svg "$out/share/icons/hicolor/scalable/apps/openmoka.svg"
            install -Dm644 src-tauri/icons/128x128.png "$out/share/icons/hicolor/128x128/apps/openmoka.png"
            install -Dm644 src-tauri/icons/128x128@2x.png "$out/share/icons/hicolor/256x256/apps/openmoka.png"
            install -Dm644 src-tauri/icons/icon.png "$out/share/icons/hicolor/512x512/apps/openmoka.png"
            install -Dm644 LICENSE "$out/share/licenses/openmoka/LICENSE"
            install -Dm644 NOTICE "$out/share/licenses/openmoka/NOTICE"

            wrapProgram "$out/bin/openmoka" \
              --prefix LD_LIBRARY_PATH : "${common.runtimeLibs}" \
              --prefix GIO_EXTRA_MODULES : "${common.gioModules}" \
              --prefix GST_PLUGIN_SYSTEM_PATH_1_0 : "${common.gstPluginsPath}" \
              --prefix PATH : "${common.runtimeTools}"
          '';
        };
      });
}
