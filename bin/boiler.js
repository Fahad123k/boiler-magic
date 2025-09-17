#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

// Arguments
const args = process.argv.slice(2);
if (args.length < 2) {
    console.log("Usage: boiler create:<type> <Name> [--controller=ControllerName] [--schema field1 field2 ...]");
    process.exit(1);
}

const [command, name, ...options] = args;
const [action, type] = command.split(":");

if (action !== "create") {
    console.log(" Invalid command. Use boiler create:<type> <Name>");
    process.exit(1);
}

// Optional controller for routes
let controllerName = null;
let schemaFields = [];
options.forEach((opt, i) => {
    if (opt.startsWith("--controller=")) {
        controllerName = opt.split("=")[1];
    } else if (opt === "--schema") {
        schemaFields = options.slice(i + 1); // all fields after --schema
    }
});

// Mapping resource folders and templates
const map = {
    controller: { folder: "controllers", template: "controller.js" },
    model: { folder: "models", template: "model.js" },
    route: { folder: "routes", template: "route.js" },
    middleware: { folder: "middleware", template: "middleware.js" },
    service: { folder: "services", template: "service.js" },
    helper: { folder: "helpers", template: "helper.js" },
    config: { folder: "config", template: "config.js" },
    migration: { folder: "migrations", template: "migration.js" },
    seeder: { folder: "seeders", template: "seeder.js" },
    test: { folder: "tests", template: "test.js" },
};

if (!map[type]) {
    console.log(` Unknown type: ${type}`);
    process.exit(1);
}

const { folder, template } = map[type];
const dirPath = path.join(process.cwd(), folder);
const filePath = path.join(dirPath, `${name}.js`);
const templatePath = path.join(__dirname, "..", "templates", template);

// Ensure folder exists
if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });

// Load template
let content = fs.readFileSync(templatePath, "utf-8");

// Replace placeholders
if (type === "route") {
    if (controllerName) {
        content = content
            .replace(/__IMPORT__/g, `const ${controllerName} = require("../controllers/${controllerName}");`)
            .replace(/__ROUTES__/g, `
router.get("/", ${controllerName}.index);
router.get("/:id", ${controllerName}.read);
router.post("/", ${controllerName}.create);
router.put("/:id", ${controllerName}.update);
router.delete("/:id", ${controllerName}.remove);
        `);
    } else {
        content = content
            .replace(/__IMPORT__/g, `// No controller linked yet`)
            .replace(/__ROUTES__/g, `// Define your routes here`);
    }
} else if (type === "model" && schemaFields.length > 0) {
    // Generate Mongoose schema dynamically
    const fieldsStr = schemaFields.map(f => `    ${f}: { type: String, required: true }`).join(",\n");
    content = `const mongoose = require("mongoose");\n\n` +
        `const ${name}Schema = new mongoose.Schema({\n${fieldsStr}\n});\n\n` +
        `module.exports = mongoose.model("${name}", ${name}Schema);`;
} else {
    content = content.replace(/__NAME__/g, name);
}

// Check for --force option
const forceFlag = options.includes("--force");

// Write file
if (fs.existsSync(filePath) && !forceFlag) {
    console.log(`  ${type} already exists: ${filePath}`);
} else {
    fs.writeFileSync(filePath, content);
    if (forceFlag && fs.existsSync(filePath)) {
        console.log(`🔄 Overwritten ${type}: ${filePath}`);
    } else {
        console.log(` Created ${type}: ${filePath}`);
    }
}
