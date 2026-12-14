/* Netro Creates — tiny page runtime.
   Renders the <template id="dc-tpl"> markup with {{holes}}, <sc-if>, <sc-for>,
   runs the page's Component class and patches the page when state changes. */
(function () {
  'use strict';

  var BOOL_PROPS = { checked: 1, muted: 1, selected: 1, disabled: 1, autoplay: 1, loop: 1, playsinline: 1, novalidate: 1, open: 1, required: 1, hidden: 1, multiple: 1, readonly: 1 };
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var ONE_HOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var parts = path.split('.');
    var v;
    for (var s = scope; s; s = s.__parent) {
      if (Object.prototype.hasOwnProperty.call(s.vars, parts[0])) { v = s.vars[parts[0]]; break; }
    }
    for (var i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function interp(text, scope) {
    var m = ONE_HOLE.exec(text);
    if (m) return lookup(m[1], scope);
    if (text.indexOf('{{') < 0) return text;
    return text.replace(HOLE, function (_, p) { return str(lookup(p, scope)); });
  }

  /* ---------- template -> virtual nodes ---------- */
  function build(nodes, scope, out) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) {
        out.push({ t: 'x', text: str(interp(n.nodeValue, scope)) });
      } else if (n.nodeType === 1) {
        var tag = n.localName;
        if (tag === 'helmet') continue;
        if (tag === 'sc-if') {
          if (interp(n.getAttribute('value') || '', scope)) build(n.childNodes, scope, out);
          continue;
        }
        if (tag === 'sc-for') {
          var list = interp(n.getAttribute('list') || '', scope) || [];
          var as = n.getAttribute('as') || 'item';
          for (var k = 0; k < list.length; k++) {
            var vars = {}; vars[as] = list[k]; vars[as + 'Index'] = k;
            build(n.childNodes, { vars: vars, __parent: scope }, out);
          }
          continue;
        }
        var v = { t: 'e', tag: tag, src: n, attrs: {}, ev: {}, ref: null, kids: [] };
        for (var a = 0; a < n.attributes.length; a++) {
          var at = n.attributes[a], name = at.name, val = interp(at.value, scope);
          if (name === 'ref') { v.ref = val; continue; }
          if (name.length > 2 && name.slice(0, 2) === 'on' && typeof val === 'function') { v.ev[name.slice(2)] = val; continue; }
          if (name.slice(0, 5) === 'hint-') continue;
          v.attrs[name] = val;
        }
        var content = tag === 'template' ? n.content.childNodes : n.childNodes;
        build(content, scope, v.kids);
        out.push(v);
      }
    }
    return out;
  }

  /* ---------- virtual nodes -> DOM ---------- */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function create(v, inSvg) {
    if (v.t === 'x') return document.createTextNode(v.text);
    var svg = v.src.namespaceURI === SVG_NS;
    var el = svg ? document.createElementNS(SVG_NS, v.src.localName) : document.createElement(v.tag);
    el.__dc = { attrs: {}, ev: {} };
    setAttrs(el, {}, v.attrs);
    setEvents(el, v.ev);
    var target = v.tag === 'template' ? el.content : el;
    for (var i = 0; i < v.kids.length; i++) target.appendChild(create(v.kids[i], svg));
    el.__dcNodes = Array.prototype.slice.call(el.childNodes);
    if (v.ref) { try { v.ref(el); } catch (e) { console.error(e); } }
    return el;
  }

  function styleMap(s) {
    var m = {};
    String(s || '').split(';').forEach(function (d) {
      var i = d.indexOf(':'); if (i < 0) return;
      var k = d.slice(0, i).trim(), val = d.slice(i + 1).trim();
      if (k) m[k] = val;
    });
    return m;
  }
  function setAttrs(el, oldA, newA) {
    var k;
    for (k in oldA) if (!(k in newA)) {
      if (k === 'class') { str(oldA[k]).split(/\s+/).forEach(function (c) { if (c) el.classList.remove(c); }); }
      else el.removeAttribute(k);
    }
    for (k in newA) {
      var nv = newA[k], ov = oldA[k];
      if (k in oldA && nv === ov) continue;
      if (k === 'class') {
        var oc = str(ov).split(/\s+/).filter(Boolean), nc = str(nv).split(/\s+/).filter(Boolean);
        oc.forEach(function (c) { if (nc.indexOf(c) < 0) el.classList.remove(c); });
        nc.forEach(function (c) { if (!el.classList.contains(c)) el.classList.add(c); });
        continue;
      }
      if (k === 'style') {
        var om = styleMap(ov), nm = styleMap(nv), p;
        for (p in om) if (!(p in nm)) el.style.removeProperty(p);
        for (p in nm) if (om[p] !== nm[p]) {
          var imp = /!important$/.test(nm[p]);
          el.style.setProperty(p, nm[p].replace(/\s*!important$/, ''), imp ? 'important' : '');
        }
        continue;
      }
      if ((k === 'value') && ('value' in el) && el.namespaceURI !== SVG_NS) {
        if (el.value !== str(nv)) el.value = str(nv);
        if (el.localName === 'select') el.__dcValue = str(nv);
        continue;
      }
      if (typeof nv === 'boolean') {
        if (BOOL_PROPS[k]) {
          var prop = k === 'playsinline' ? 'playsInline' : (k === 'novalidate' ? 'noValidate' : (k === 'autoplay' ? 'autoplay' : k));
          try { el[prop] = nv; } catch (e) {}
        }
        if (nv) el.setAttribute(k, ''); else el.removeAttribute(k);
        continue;
      }
      if (nv == null) { el.removeAttribute(k); continue; }
      el.setAttribute(k, typeof nv === 'object' ? '' : String(nv));
    }
  }
  function evName(n, el) {
    if (n === 'change') {
      var t = (el.getAttribute('type') || '').toLowerCase();
      if (el.localName === 'select' || t === 'checkbox' || t === 'radio' || t === 'file') return 'change';
      return 'input';
    }
    if (n === 'doubleclick') return 'dblclick';
    return n;
  }
  function setEvents(el, ev) {
    var cur = el.__dc.ev;
    Object.keys(ev).forEach(function (n) {
      var real = evName(n, el);
      if (!cur[real]) {
        el.addEventListener(real, function (e) { var h = el.__dc.ev[real]; if (h) h(e); },
          /^touch/.test(real) ? { passive: true } : false);
      }
      cur[real] = ev[n];
    });
    Object.keys(cur).forEach(function (r) {
      if (!Object.keys(ev).some(function (n) { return evName(n, el) === r; })) cur[r] = null;
    });
  }

  function patchKids(parent, oldK, newK, inSvg) {
    var nodes = parent.__dcNodes || [];
    var next = [];
    var anchor = null;
    for (var i = 0; i < newK.length; i++) {
      var nv = newK[i], ov = oldK[i], node = nodes[i];
      if (ov && node && node.parentNode === parent && ov.t === nv.t && (nv.t === 'x' || (ov.tag === nv.tag && ov.src === nv.src))) {
        if (nv.t === 'x') { if (ov.text !== nv.text) node.nodeValue = nv.text; }
        else {
          setAttrs(node, ov.attrs, nv.attrs);
          setEvents(node, nv.ev);
          patchKids(node, ov.kids, nv.kids, inSvg || nv.tag === 'svg');
          if (node.localName === 'select' && node.__dcValue != null && node.value !== node.__dcValue) node.value = node.__dcValue;
        }
      } else {
        var fresh = create(nv, inSvg);
        if (node && node.parentNode === parent) parent.replaceChild(fresh, node);
        else parent.insertBefore(fresh, anchor ? anchor.nextSibling : parent.firstChild);
        node = fresh;
      }
      next.push(node);
      anchor = node;
    }
    for (var j = newK.length; j < nodes.length; j++) if (nodes[j] && nodes[j].parentNode === parent) parent.removeChild(nodes[j]);
    parent.__dcNodes = next;
  }

  /* ---------- component base ---------- */
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state, this.props);
    this.state = Object.assign({}, this.state, patch || {});
    if (patch && 'lang' in patch) { try { localStorage.setItem('nc-lang', patch.lang); } catch (e) {} }
    var self = this;
    if (!this.__pending) { this.__pending = true; Promise.resolve().then(function () { self.__pending = false; self.__render(); }); }
  };
  window.DCLogic = DCLogic;

  function startLang() {
    var ok = ['en', 'nl', 'de', 'fr', 'es'];
    try { var s = localStorage.getItem('nc-lang'); if (ok.indexOf(s) >= 0) return s; } catch (e) {}
    var b = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
    return ok.indexOf(b) >= 0 ? b : 'en';
  }

  function mount() {
    var tpl = document.getElementById('dc-tpl');
    var code = document.querySelector('script[type="text/x-dc"]');
    if (!tpl || !code) return;
    // helmet children go to <head>
    Array.prototype.forEach.call(tpl.content.querySelectorAll('helmet'), function (h) {
      Array.prototype.slice.call(h.childNodes).forEach(function (c) { if (c.nodeType === 1) document.head.appendChild(document.importNode(c, true)); });
    });
    var props = {};
    try {
      var spec = JSON.parse(code.getAttribute('data-props') || '{}');
      Object.keys(spec).forEach(function (k) { if (k[0] !== '$' && spec[k] && 'default' in spec[k]) props[k] = spec[k]['default']; });
    } catch (e) {}
    Object.assign(props, window.NC_PROPS || {});
    var Component = new Function('DCLogic', code.textContent + '\n;return Component;')(DCLogic);
    var comp = new Component(props);
    if (!comp.state) comp.state = {};
    if (!comp.state.lang) comp.state.lang = startLang();
    try { document.documentElement.lang = comp.state.lang; } catch (e) {}
    var host = document.createElement('div');
    host.id = 'dc-root';
    tpl.parentNode.insertBefore(host, tpl);
    var old = [];
    var mounted = false;
    comp.__render = function () {
      var vals = comp.renderVals() || {};
      var tree = build(tpl.content.childNodes, { vars: vals }, []);
      patchKids(host, old, tree, false);
      old = tree;
      if (!mounted) { mounted = true; if (comp.componentDidMount) comp.componentDidMount(); document.dispatchEvent(new Event('dc:mounted')); }
      else if (comp.componentDidUpdate) comp.componentDidUpdate();
      document.dispatchEvent(new Event('dc:rendered'));
    };
    window.__dc = comp;
    comp.__render();
  }

  function boot() {
    var ready = window.NC_READY || Promise.resolve();
    ready.then(mount, mount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
