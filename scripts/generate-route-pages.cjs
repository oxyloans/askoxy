const fs = require("node:fs/promises");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

const validStaticPath = /^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;

function collectRoutes(source, filename = "App.tsx") {
  const tree = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  if (tree.parseDiagnostics.length) {
    throw new Error("Unable to parse " + filename);
  }

  const staticPaths = new Set();
  const dynamicPaths = new Set();

  function visitRoute(node, parent) {
    if (ts.isJsxFragment(node)) {
      node.children.forEach((child) => visitRoute(child, parent));
      return;
    }

    if (ts.isJsxExpression(node)) {
      if (node.expression) {
        const visitExpression = (expression) => {
          if (
            ts.isJsxElement(expression) ||
            ts.isJsxSelfClosingElement(expression) ||
            ts.isJsxFragment(expression)
          ) {
            visitRoute(expression, parent);
          } else {
            ts.forEachChild(expression, visitExpression);
          }
        };

        visitExpression(node.expression);
      }
      return;
    }

    if (!ts.isJsxElement(node) && !ts.isJsxSelfClosingElement(node)) {
      return;
    }

    const opening = ts.isJsxElement(node) ? node.openingElement : node;

    const tag = opening.tagName.getText(tree);

    if (tag === "Fragment" || tag === "React.Fragment") {
      if (ts.isJsxElement(node)) {
        node.children.forEach((child) => visitRoute(child, parent));
      }
      return;
    }

    if (tag !== "Route") return;

    const attribute = opening.attributes.properties.find(
      (prop) => ts.isJsxAttribute(prop) && prop.name.getText(tree) === "path",
    );

    let declared = null;

    if (attribute) {
      const value = attribute.initializer;

      if (value && ts.isStringLiteral(value)) {
        declared = value.text;
      } else if (
        value &&
        ts.isJsxExpression(value) &&
        value.expression &&
        (ts.isStringLiteral(value.expression) ||
          ts.isNoSubstitutionTemplateLiteral(value.expression))
      ) {
        declared = value.expression.text;
      } else {
        throw new Error("Non-literal route path: " + attribute.getText(tree));
      }
    }

    let full = parent;

    if (declared !== null) {
      full =
        (declared.startsWith("/") ? declared : parent + "/" + declared)
          .replace(/\/{2,}/g, "/")
          .replace(/\/+$/, "") || "/";

      if (full !== "/" && full !== "/*") {
        if (/[?:*]/.test(full)) {
          dynamicPaths.add(full);
        } else {
          if (!validStaticPath.test(full)) {
            throw new Error("Invalid route: " + full);
          }
          staticPaths.add(full);
        }
      }
    }

    if (ts.isJsxElement(node)) {
      node.children.forEach((child) => visitRoute(child, full));
    }
  }

  function scan(node) {
    if (
      ts.isJsxElement(node) &&
      node.openingElement.tagName.getText(tree) === "Routes"
    ) {
      node.children.forEach((child) => visitRoute(child, "/"));
      return;
    }

    ts.forEachChild(node, scan);
  }

  scan(tree);

  if (!staticPaths.size) {
    throw new Error("No static routes found");
  }

  return {
    staticPaths: [...staticPaths].sort(),
    dynamicPaths: [...dynamicPaths].sort(),
  };
}

async function generateRoutePages({
  sourcePath = path.join(root, "src", "App.tsx"),
  outDir = path.resolve(root, process.env.BUILD_PATH || "build"),
} = {}) {
  const { staticPaths, dynamicPaths } = collectRoutes(
    await fs.readFile(sourcePath, "utf8"),
    sourcePath,
  );

  const html = await fs.readFile(path.join(outDir, "index.html"), "utf8");

  if (/(?:src|href)\s*=\s*["'](?:\.\/)?static\//i.test(html)) {
    throw new Error("Build contains relative asset URLs");
  }

  const written = [];
  const preserved = [];

  for (const route of staticPaths) {
    const target = path.join(outDir, route.slice(1), "index.html");

    await fs.mkdir(path.dirname(target), {
      recursive: true,
    });

    try {
      await fs.writeFile(target, html, {
        encoding: "utf8",
        flag: "wx",
      });

      written.push(route);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;

      if ((await fs.readFile(target, "utf8")) === html) {
        written.push(route);
      } else {
        preserved.push(route);
      }
    }
  }

  return { written, preserved, dynamicPaths };
}

if (require.main === module) {
  generateRoutePages()
    .then(({ written, preserved, dynamicPaths }) => {
      console.log(`Generated ${written.length} route pages`);

      if (preserved.length) {
        console.warn("Preserved existing pages:", preserved);
      }

      console.log(
        `${dynamicPaths.length} dynamic route patterns require SPA rewrite`,
      );
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

module.exports = { collectRoutes, generateRoutePages };
