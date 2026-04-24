const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ---------------- VALIDATION ----------------
function isValidEdge(edge) {
    if (!edge || typeof edge !== "string") return false;

    const trimmed = edge.trim();
    const regex = /^[A-Z]->[A-Z]$/;

    if (!regex.test(trimmed)) return false;

    const [parent, child] = trimmed.split("->");
    if (parent === child) return false;

    return true;
}

// ---------------- PROCESS INPUT ----------------
function processEdges(data) {
    const validEdges = [];
    const invalid = [];
    const duplicates = [];
    const seen = new Set();

    for (let edge of data) {
        if (!isValidEdge(edge)) {
            invalid.push(edge);
            continue;
        }

        const trimmed = edge.trim();

        if (seen.has(trimmed)) {
            if (!duplicates.includes(trimmed)) {
                duplicates.push(trimmed);
            }
        } else {
            seen.add(trimmed);
            validEdges.push(trimmed);
        }
    }

    return { validEdges, invalid, duplicates };
}

// ---------------- BUILD GRAPH ----------------
function buildGraph(edges) {
    const graph = {};
    const parentOf = {};

    for (let edge of edges) {
        const [parent, child] = edge.split("->");

        // handle multi-parent → keep first
        if (parentOf[child]) continue;

        parentOf[child] = parent;

        if (!graph[parent]) graph[parent] = [];
        graph[parent].push(child);
    }

    return graph;
}

// ---------------- GET ALL NODES ----------------
function getAllNodes(graph) {
    const nodes = new Set();

    for (let parent in graph) {
        nodes.add(parent);
        for (let child of graph[parent]) {
            nodes.add(child);
        }
    }

    return Array.from(nodes);
}

// ---------------- FIND COMPONENTS ----------------
function getComponents(graph) {
    const visited = new Set();
    const components = [];

    function dfs(node, comp) {
        if (visited.has(node)) return;
        visited.add(node);
        comp.push(node);

        for (let child of graph[node] || []) {
            dfs(child, comp);
        }

        // reverse traversal
        for (let parent in graph) {
            if (graph[parent].includes(node)) {
                dfs(parent, comp);
            }
        }
    }

    const nodes = getAllNodes(graph);

    for (let node of nodes) {
        if (!visited.has(node)) {
            const comp = [];
            dfs(node, comp);
            components.push(comp);
        }
    }

    return components;
}

// ---------------- FIND ROOT ----------------
function findRoot(component, graph) {
    const childSet = new Set();

    for (let node of component) {
        for (let child of graph[node] || []) {
            childSet.add(child);
        }
    }

    const roots = component.filter(n => !childSet.has(n));

    if (roots.length > 0) return roots.sort()[0];

    // cycle case
    return component.sort()[0];
}

// ---------------- CYCLE DETECTION ----------------
function hasCycle(node, graph, visited, stack) {
    if (!visited.has(node)) {
        visited.add(node);
        stack.add(node);

        for (let child of graph[node] || []) {
            if (!visited.has(child) && hasCycle(child, graph, visited, stack)) {
                return true;
            } else if (stack.has(child)) {
                return true;
            }
        }
    }

    stack.delete(node);
    return false;
}

// ---------------- BUILD TREE ----------------
function buildTree(node, graph) {
    let obj = {};
    for (let child of graph[node] || []) {
        obj[child] = buildTree(child, graph);
    }
    return obj;
}

// ---------------- DEPTH ----------------
function getDepth(node, graph) {
    if (!graph[node] || graph[node].length === 0) return 1;

    let max = 0;
    for (let child of graph[node]) {
        max = Math.max(max, getDepth(child, graph));
    }
    return max + 1;
}

// ---------------- API ----------------
app.post("/bfhl", (req, res) => {
    try {
        const { data } = req.body;

        const { validEdges, invalid, duplicates } = processEdges(data);
        const graph = buildGraph(validEdges);

        const components = getComponents(graph);

        const hierarchies = [];
        let totalTrees = 0;
        let totalCycles = 0;

        let maxDepth = 0;
        let largestRoot = "";

        for (let comp of components) {
            const root = findRoot(comp, graph);

            const visited = new Set();
            const stack = new Set();

            if (hasCycle(root, graph, visited, stack)) {
                hierarchies.push({
                    root: root,
                    tree: {},
                    has_cycle: true
                });
                totalCycles++;
            } else {
                const tree = { [root]: buildTree(root, graph) };
                const depth = getDepth(root, graph);

                hierarchies.push({
                    root: root,
                    tree: tree,
                    depth: depth
                });

                totalTrees++;

                if (
                    depth > maxDepth ||
                    (depth === maxDepth && (largestRoot === "" || root < largestRoot))
                ) {
                    maxDepth = depth;
                    largestRoot = root;
                }
            }
        }

        res.json({
            user_id: "viswak_17012005",
            email_id: "vt7056@srmist.edu.in",
            college_roll_number: "RA2311028010047",
            hierarchies: hierarchies,
            invalid_entries: invalid,
            duplicate_edges: duplicates,
            summary: {
                total_trees: totalTrees,
                total_cycles: totalCycles,
                largest_tree_root: largestRoot
            }
        });

    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// ---------------- SERVER ----------------
app.listen(3000, () => {
    console.log("🚀 Server running on http://localhost:3000");
});