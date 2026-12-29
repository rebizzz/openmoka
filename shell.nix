{ pkgs ? import <nixpkgs> {} }:
pkgs.mkShell {
  nativeBuildInputs = with pkgs; [
    pkg-config
    rustc
    cargo
    rustfmt
    clippy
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
  LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath (with pkgs; [
    gtk-layer-shell
    libayatana-appindicator
    libx11
    libxtst
    libxi
    alsa-lib
    webkitgtk_4_1
    gtk3
  ]);
  GIO_EXTRA_MODULES = "${pkgs.glib-networking}/lib/gio/modules";
  GST_PLUGIN_SYSTEM_PATH_1_0 = pkgs.lib.makeSearchPath "lib/gstreamer-1.0" [
    pkgs.gst_all_1.gstreamer.out
    pkgs.gst_all_1.gst-plugins-base.out
    pkgs.gst_all_1.gst-plugins-good.out
    pkgs.gst_all_1.gst-plugins-bad.out
  ];
}
