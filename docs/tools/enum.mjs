// Enumerate top-level declarations in the legacy app's inline scripts.
// "Top level" = a script's program body, plus the body of any statement-level IIFE wrapper
// (recursively), plus bodies of statement-level calls that take a function as wrapper
// (e.g. ready(()=>{...})). Function and class bodies are NOT descended into.
import fs from "node:fs";
import * as acorn from "acorn";

const file = process.argv[2];
const src = fs.readFileSync(file, "utf8");
const re = /<script>([\s\S]*?)<\/script>/g;
const out = [];
let m, si = 0, curCopy = "", curMod = "";
const lineOf = (off) => src.slice(0, off).split("\n").length;

function wrapperBody(expr) {
  // returns block body statements if expr is (fn)(...) / fn(...)(...) with function arg used as wrapper
  if (!expr) return null;
  if (expr.type === "UnaryExpression") expr = expr.argument;
  if (expr.type !== "CallExpression") return null;
  const c = expr.callee;
  if ((c.type === "FunctionExpression" || c.type === "ArrowFunctionExpression") && c.body.type === "BlockStatement")
    return c.body.body;
  if (c.type === "CallExpression") return wrapperBody(c);
  // call taking a single function argument as wrapper (e.g. something(()=>{...}))
  if (c.type === "ParenthesizedExpression") return wrapperBody({ ...expr, callee: c.expression });
  return null;
}

function kindOfInit(init) {
  if (!init) return "uninit";
  if (init.type === "ArrowFunctionExpression" || init.type === "FunctionExpression") return "function";
  if (init.type === "CallExpression" && (init.callee.type === "ArrowFunctionExpression" || init.callee.type === "FunctionExpression")) return "iife-value";
  if (init.type === "ObjectExpression") return "object";
  if (init.type === "ArrayExpression") return "array";
  if (init.type === "Literal" || init.type === "TemplateLiteral") return "literal";
  if (init.type === "ClassExpression") return "class";
  return init.type;
}

function walkBody(body, base, depth, wrapperLine) {
  for (const st of body) {
    const L = base + st.start, E = base + st.end; const stmt = L;
    const line = lineOf(L), endLine = lineOf(E);
    if (st.type === "FunctionDeclaration") {
      out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "function", name: st.id.name, line, endLine, bytes: E - L, depth });
    } else if (st.type === "ClassDeclaration") {
      out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "class", name: st.id.name, line, endLine, bytes: E - L, depth });
    } else if (st.type === "VariableDeclaration") {
      for (const d of st.declarations) {
        const names = d.id.type === "Identifier" ? [d.id.name] : (d.id.properties || d.id.elements || []).map(p => p && (p.value?.name || p.name || p.key?.name)).filter(Boolean);
        const dl = lineOf(base + d.start), de = lineOf(base + d.end);
        out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: kindOfInit(d.init), decl: st.kind, name: names.join(","), line: dl, endLine: de, bytes: d.end - d.start, depth, module: curMod });
        const MODS = ["floor", "lab", "explore", "fmap"];
        if (kindOfInit(d.init) === "iife-value" && MODS.includes(names[0]) && d.init.callee.body.type === "BlockStatement") {
          const prev = curMod; curMod = names[0];
          walkBody(d.init.callee.body.body, base, depth + 1);
          curMod = prev;
        }
      }
    } else if (st.type === "ExpressionStatement") {
      let ex = st.expression;
      if (ex.type === "CallExpression" && ex.callee.type === "ConditionalExpression") {
        out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "wrapper", name: "(language switch: " + src.slice(base+ex.callee.test.start, base+ex.callee.test.end) + " ? FR copy : EN copy)", line, endLine, bytes: E - L, depth });
        for (const [lab, br] of [["fr", ex.callee.consequent], ["en", ex.callee.alternate]]) {
          const b = wrapperBody({ type: "CallExpression", callee: br.type === "ParenthesizedExpression" ? br.expression : br, arguments: [] });
          curCopy = lab; walkBody(b, base, depth + 1, line); curCopy = "";
        }
        continue;
      }
      const inner = wrapperBody(st.expression);
      if (inner) {
        out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "wrapper", name: "(wrapper)", line, endLine, bytes: E - L, depth });
        walkBody(inner, base, depth + 1, line);
      } else {
        out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "statement", name: src.slice(L, Math.min(E, L + 70)).replace(/\s+/g, " "), line, endLine, bytes: E - L, depth });
      }
    } else if (st.type === "EmptyStatement") {
    } else {
      out.push({ stmt, module: curMod, copy: curCopy, script: si, kind: "statement:" + st.type, name: src.slice(L, Math.min(E, L + 70)).replace(/\s+/g, " "), line, endLine, bytes: E - L, depth });
    }
  }
}

while ((m = re.exec(src))) {
  si++;
  const code = m[1];
  const base = m.index + "<script>".length;
  const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
  walkBody(ast.body, base, 0);
}
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
const c = {};
for (const o of out) c[o.script + ":" + o.kind] = (c[o.script + ":" + o.kind] || 0) + 1;
console.log(out.length, c);
