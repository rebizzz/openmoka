{ pkgs }:
let
  nativeBuildInputs = with pkgs; [
    pkg-config
    rustc
    cargo
    rustfmt
    clippy
    wrapGAppsHook3
    makeWrapper
    bun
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
    wtype
    xdotool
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

  runtimeTools = pkgs.lib.makeBinPath [
    pkgs.xdotool
    pkgs.wtype
    pkgs.ydotool
  ];

  gioModules = "${pkgs.glib-networking}/lib/gio/modules";

  gstPluginsPath = pkgs.lib.makeSearchPath "lib/gstreamer-1.0" [
    pkgs.gst_all_1.gstreamer.out
    pkgs.gst_all_1.gst-plugins-base.out
    pkgs.gst_all_1.gst-plugins-good.out
    pkgs.gst_all_1.gst-plugins-bad.out
  ];
in {
  inherit
    nativeBuildInputs
    buildInputs
    runtimeLibs
    runtimeTools
    gioModules
    gstPluginsPath
    ;
}
