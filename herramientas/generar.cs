// Genera datos/4.txt ... datos/8.txt a partir de RLA-ES (Hunspell) y FrequencyWords.
// Cada archivo tiene tres líneas (palabras separadas por espacios):
//   1) comunes   2) las que añade "amplia"   3) el resto del diccionario
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

public static class Generador
{
    class Regla { public string Quita, Pone; public List<HashSet<char>> Cond; public List<bool> Neg; public List<string> Sigue; }

    const string Letras = "abcdefghijklmnñopqrstuvwxyzáéíóúü";
    // Palabras que nunca salen como solución en "común" ni en "amplia" (sí se aceptan como intento).
    static readonly Regex Ofensivas = new Regex(
        "^(put[aoeiy].*|puter.*|hijoput.*|coñ[oa].*|coñ[ai]z.*|poll(a|ón|ito|azo)|follar.*|follad.*|follón|foll[ae]|jod[eaio].*|joder|mierd.*|" +
        "caga.*|cagó.*|cago.*|cague.*|cagón|caca|culo|culos|culear|culer.*|culón|mari[cq].*|marimach.*|boller[ao]|tortiller[ao]|zorra|zorrón|" +
        "furcia|ramera|fulana|golfa|gilip.*|capull.*|cabr[oó]n.*|cabrear|cojon.*|cojón|cojudo|pendej.*|ching.*|verga|vergas|pinche|" +
        "chocho|chichi|chumino|picha|pija|pijo|pajer[oa]|pajill.*|paja|teta|tetas|tetona|tetón|tetamen|pezón|" +
        "negrata|sudaca|moraco|moro|mora|panchito|gabach.*|gring.*|gitan.*|" +
        "subnorm.*|retrasad.*|mongol.*|tarad[oa]|imbécil|idiota|estúpid.*|bastard.*|" +
        "viola[rc].*|violad.*|violó|pedófil.*|pederast.*|incest.*|orgasm.*|semen|esperma|penes?|vagina|vulva|clítoris|escroto|ano|anal|" +
        "porno.*|prostit.*|masturb.*|eyacul.*|coit.*|felación|sodom.*|nazi.*|zoofil.*|lesbi.*|travest.*|travelo|suicid.*|" +
        "mamón|mamada|mamona|meada|mear|meón|pis|pedo|pedorr.*|zurull.*|boludo|boluda|huev[oó]n.*|culiar|concha)$");

    static List<string> Marcas(string s)
    {
        var l = new List<string>();
        var e = StringInfo.GetTextElementEnumerator(s);
        while (e.MoveNext()) l.Add((string)e.Current);
        return l;
    }

    static void LeerCond(string c, Regla r)
    {
        r.Cond = new List<HashSet<char>>(); r.Neg = new List<bool>();
        if (c == ".") return;
        for (int i = 0; i < c.Length; i++)
        {
            if (c[i] == '[')
            {
                int j = c.IndexOf(']', i); bool n = c[i + 1] == '^';
                r.Cond.Add(new HashSet<char>(c.Substring(i + (n ? 2 : 1), j - i - (n ? 2 : 1)))); r.Neg.Add(n);
                i = j;
            }
            else if (c[i] == '.') { r.Cond.Add(new HashSet<char>()); r.Neg.Add(true); }
            else { r.Cond.Add(new HashSet<char> { c[i] }); r.Neg.Add(false); }
        }
    }

    static bool Cumple(string w, Regla r, bool pref)
    {
        int n = r.Cond.Count; if (w.Length < n) return false;
        int o = pref ? 0 : w.Length - n;
        for (int i = 0; i < n; i++) if (r.Cond[i].Contains(w[o + i]) == r.Neg[i]) return false;
        return true;
    }

    static string Suf(string w, Regla r)
    {
        if (!w.EndsWith(r.Quita, StringComparison.Ordinal) || !Cumple(w, r, false)) return null;
        return w.Substring(0, w.Length - r.Quita.Length) + r.Pone;
    }

    static bool Valida(string w)
    {
        if (w.Length < 4 || w.Length > 8) return false;
        bool vocal = false;
        foreach (char c in w) { if (Letras.IndexOf(c) < 0) return false; if ("aeiouáéíóúü".IndexOf(c) >= 0) vocal = true; }
        return vocal;
    }

    static readonly Dictionary<string, HashSet<string>> leidas = new Dictionary<string, HashSet<string>>();
    static HashSet<string> Lista(string dir, string f)
    {
        HashSet<string> h;
        if (!leidas.TryGetValue(f, out h)) leidas[f] = h = new HashSet<string>(File.ReadAllText(Path.Combine(dir, f), Encoding.UTF8).Split(new[] { ' ', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries));
        return h;
    }

    public static string Plana(string w)
    {
        return w.Replace('á', 'a').Replace('é', 'e').Replace('í', 'i').Replace('ó', 'o').Replace('ú', 'u').Replace('ü', 'u');
    }

    public static string Generar(string fuente, string salida, string listas, int[] comunes, int minAmplia)
    {
        var todas = new HashSet<string>(StringComparer.Ordinal);
        var lemas = new HashSet<string>(StringComparer.Ordinal);      // sustantivos, adjetivos y verbos
        var sueltas = new HashSet<string>(StringComparer.Ordinal);    // entradas sin flexión
        

        foreach (var aff in Directory.GetFiles(fuente, "es_*.aff"))
        {
            var suf = new Dictionary<string, List<Regla>>(); var pre = new Dictionary<string, List<Regla>>();
            foreach (var linea in File.ReadAllLines(aff, Encoding.UTF8))
            {
                bool p = linea.StartsWith("PFX "); if (!p && !linea.StartsWith("SFX ")) continue;
                var t = linea.Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
                if (t.Length < 5) continue;
                var r = new Regla { Quita = t[2] == "0" ? "" : t[2] };
                var q = t[3].Split('/');
                r.Pone = q[0] == "0" ? "" : q[0]; r.Sigue = q.Length > 1 ? Marcas(q[1]) : null;
                LeerCond(t[4], r);
                var d = p ? pre : suf; List<Regla> l;
                if (!d.TryGetValue(t[1], out l)) d[t[1]] = l = new List<Regla>();
                l.Add(r);
            }
            foreach (var linea in File.ReadAllLines(Path.ChangeExtension(aff, "dic"), Encoding.UTF8).Skip(1))
            {
                var q = linea.Trim().Split('/'); var w = q[0];
                if (w.Length == 0 || w.Any(c => Letras.IndexOf(c) < 0)) continue; // fuera nombres propios y siglas
                var m = q.Length > 1 ? Marcas(q[1]) : new List<string>();
                var formas = new List<string>();
                foreach (var f in m)
                {
                    List<Regla> l; if (!suf.TryGetValue(f, out l)) continue;
                    foreach (var r in l)
                    {
                        var x = Suf(w, r); if (x == null) continue; formas.Add(x);
                        if (r.Sigue == null) continue;
                        foreach (var g in r.Sigue)
                        {
                            List<Regla> l2; if (!suf.TryGetValue(g, out l2)) continue;
                            foreach (var r2 in l2) { var y = Suf(x, r2); if (y != null) formas.Add(y); }
                        }
                    }
                }
                foreach (var x in formas) if (Valida(x)) { todas.Add(x); }
                if (Valida(w)) { todas.Add(w); if (formas.Count > 0) lemas.Add(w); else sueltas.Add(w); }
                foreach (var f in m)
                {
                    List<Regla> l; if (!pre.TryGetValue(f, out l)) continue;
                    foreach (var r in l)
                    {
                        if (Cumple(w, r, true) && w.StartsWith(r.Quita)) { var x = r.Pone + w.Substring(r.Quita.Length); if (Valida(x)) todas.Add(x); }
                        foreach (var b in formas)
                            if (b.Length < 8 && b.StartsWith(r.Quita) && Cumple(b, r, true)) { var x = r.Pone + b.Substring(r.Quita.Length); if (Valida(x)) todas.Add(x); }
                    }
                }
            }
        }
        // Las entradas sin flexión mezclan adverbios y conjugaciones irregulares: solo valen las revisadas a mano.
        foreach (var w in sueltas) if (Lista(listas, "sin_flexion_permitidas.txt").Contains(w)) lemas.Add(w);
        lemas.ExceptWith(Lista(listas, "excluidas.txt"));

        var frec = new Dictionary<string, long>(StringComparer.Ordinal);
        foreach (var linea in File.ReadLines(Path.Combine(fuente, "es_full.txt"), Encoding.UTF8))
        {
            int i = linea.IndexOf(' '); if (i < 4 || i > 8) continue;
            var w = linea.Substring(0, i); if (lemas.Contains(w)) frec[w] = long.Parse(linea.Substring(i + 1));
        }

        var info = new StringBuilder(); Directory.CreateDirectory(salida);
        for (int n = 4; n <= 8; n++)
        {
            var orden = lemas.Where(w => w.Length == n && !Ofensivas.IsMatch(w) && frec.ContainsKey(w))
                             .OrderByDescending(w => frec[w]).ThenBy(w => w, StringComparer.Ordinal).ToList();
            var com = orden.Take(comunes[n - 4]).ToList();
            var amp = orden.Skip(com.Count).Where(w => frec[w] >= minAmplia).ToList();
            var ya = new HashSet<string>(com.Concat(amp));
            var resto = todas.Where(w => w.Length == n && !ya.Contains(w)).ToList();
            foreach (var l in new[] { com, amp, resto }) l.Sort(StringComparer.Ordinal);
            File.WriteAllText(Path.Combine(salida, n + ".txt"), string.Join("\n", new[] { com, amp, resto }.Select(l => string.Join(" ", l))), new UTF8Encoding(false));
            info.AppendLine(string.Format("{0} letras: comunes {1} (frec. min. {2}), amplia {3}, total {4}, intentos distintos {5}", n, com.Count, frec[orden[com.Count - 1]],
                com.Count + amp.Count, com.Count + amp.Count + resto.Count, new HashSet<string>(ya.Concat(resto).Select(Plana)).Count));
            info.AppendLine("   dudosas en comun: " + string.Join(" ", orden.Take(com.Count).Skip(com.Count - 60)));
            info.AppendLine("   muestra comun: " + string.Join(" ", com.Where((w, i) => i % 12 == 5).Take(70)));
            info.AppendLine("   muestra amplia: " + string.Join(" ", amp.Where((w, i) => i % (amp.Count / 50 + 1) == 3)));
        }
        return info.ToString();
    }
}
