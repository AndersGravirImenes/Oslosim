// New game files from oslosim.no, without a new app. The app comes with the whole game, and only files that have changed are fetched, each checked against its checksum.
// A new version is used the next time the app starts, and only when all of it has arrived. See tools/files.py for the list. The iPhone app does the same in Update.swift
package no.oslosim.app;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

final class Update {
    static final int SHELL = 1; // see NEEDS in tools/files.py
    static final long SMALL = 5_000_000; // more than this waits for wifi
    interface Net { boolean paid(); }

    static final class Listing {
        int needs; List<String> commits; final Map<String, String> sum = new HashMap<>(); final Map<String, Long> size = new HashMap<>(); String text;
        static Listing read(String s) throws IOException {
            Listing l = new Listing(); l.text = s; String[] L = s.split("\n"); if (!s.endsWith("\n") || L.length < 3 || !L[0].matches("oslosim \\d{1,6}")) throw new IOException("not a list");
            l.needs = Integer.parseInt(L[0].substring(8)); l.commits = Arrays.asList(L[1].split(" "));
            for (int i = 2; i < L.length; i++) {
                String[] p = L[i].split(" "); if (p.length != 3 || !p[0].matches("[0-9a-f]{64}") || !p[1].matches("\\d{1,9}") || !p[2].matches("\\w[\\w./-]*") || p[2].contains("..")) throw new IOException("bad line " + i);
                l.sum.put(p[2], p[0]); l.size.put(p[2], Long.valueOf(p[1]));
            }
            if (!l.sum.containsKey("index.html")) throw new IOException("no start page");
            return l;
        }
        String head() { return commits.get(0); }
        boolean follows(Listing o) { return !head().equals(o.head()) && commits.contains(o.head()); }
    }

    private final File dir, now, busy; private final Listing own; final Listing used;

    Update(File dir, String ownList) throws IOException {
        this.dir = dir; now = new File(dir, "now.txt"); busy = new File(dir, "busy"); dir.mkdirs(); own = Listing.read(ownList); Listing u = own;
        // a newer app from the store may already have more than what was fetched before
        try { if (now.exists()) { Listing n = Listing.read(text(new FileInputStream(now))); if (n.follows(own) && n.needs <= SHELL && whole(n)) u = n; else now.delete(); } } catch (IOException e) { now.delete(); }
        used = u;
        if (!busy.exists()) { Set<String> keep = new HashSet<>(used.sum.values()); File[] F = dir.listFiles(); if (F != null) for (File f : F) if (!f.equals(now) && !keep.contains(f.getName())) f.delete(); }
    }
    private boolean mine(String name, String sum) { return sum.equals(own.sum.get(name)); }
    private boolean whole(Listing l) { for (Map.Entry<String, String> e : l.sum.entrySet()) if (!mine(e.getKey(), e.getValue()) && new File(dir, e.getValue()).length() != l.size.get(e.getKey())) return false; return true; }

    // the fetched file with this name, or null when the one in the app is the right one
    File file(String name) { String s = used.sum.get(name); return s == null || mine(name, s) ? null : new File(dir, s); }
    boolean has(String name) { return used.sum.containsKey(name); }

    // true when a new version is ready for the next start
    boolean fetch(String site, Net net) throws IOException {
        Listing n = Listing.read(new String(get(site + "files.txt?" + System.currentTimeMillis(), 2_000_000), StandardCharsets.UTF_8)); if (!n.follows(used) || n.needs > SHELL) return false;
        Map<String, String> want = new HashMap<>(); long sum = 0;
        for (Map.Entry<String, String> e : n.sum.entrySet()) if (!mine(e.getKey(), e.getValue()) && new File(dir, e.getValue()).length() != n.size.get(e.getKey()) && want.put(e.getValue(), e.getKey()) == null) sum += n.size.get(e.getKey());
        if (sum > SMALL && net.paid()) return false;
        new FileOutputStream(busy).close(); // what has arrived is kept if the app is closed now
        for (Map.Entry<String, String> e : want.entrySet()) {
            byte[] b = get(site + e.getValue() + "?" + e.getKey().substring(0, 12), n.size.get(e.getValue())); if (!sha(b).equals(e.getKey())) throw new IOException("wrong checksum: " + e.getValue()); write(new File(dir, e.getKey()), b);
        }
        if (!whole(n)) throw new IOException("not whole"); write(now, n.text.getBytes(StandardCharsets.UTF_8)); busy.delete(); return true;
    }

    private void write(File f, byte[] b) throws IOException {
        File t = new File(dir, "part"); try (FileOutputStream o = new FileOutputStream(t)) { o.write(b); o.getFD().sync(); } if (!t.renameTo(f)) throw new IOException("could not save " + f.getName());
    }
    private static byte[] get(String u, long max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
        try { if (c.getResponseCode() != 200) throw new IOException(c.getResponseCode() + " " + u); return all(c.getInputStream(), max); } finally { c.disconnect(); }
    }
    private static byte[] all(InputStream in, long max) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] q = new byte[16384]; try (InputStream i = in) { for (int n; (n = i.read(q)) > 0; ) { b.write(q, 0, n); if (b.size() > max) throw new IOException("too large"); } } return b.toByteArray();
    }
    static String text(InputStream in) throws IOException { return new String(all(in, 2_000_000), StandardCharsets.UTF_8); }
    private static String sha(byte[] b) throws IOException {
        try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); }
    }
}
