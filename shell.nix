{ pkgs ? import <nixpkgs> {} }:
let
  common = import ./nix/common.nix { inherit pkgs; };
in
pkgs.mkShell {
  inherit (common) nativeBuildInputs buildInputs;
  LD_LIBRARY_PATH = common.runtimeLibs;
  GIO_EXTRA_MODULES = common.gioModules;
  GST_PLUGIN_SYSTEM_PATH_1_0 = common.gstPluginsPath;
}
