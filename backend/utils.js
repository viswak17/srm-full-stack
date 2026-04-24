function isValidEdge(edge) {
    if (!edge || typeof edge !== "string") return false;

    const trimmed = edge.trim();
    const regex = /^[A-Z]->[A-Z]$/;

    if (!regex.test(trimmed)) return false;

    const [parent, child] = trimmed.split("->");
    if (parent === child) return false;

    return true;
}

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

// 🔥 HANDLE multi-parent correctly
function buildGraph(edges) {
    const graph = {};
    const parentOf = {};
    const childSet = new Set();

    for (let edge of edges) {
        const [parent, child] = edge.split("->");

        // multi-parent: keep first parent only
        if (parentOf[child]) continue;

        parentOf[child] = parent;

        if (!graph[parent]) graph[parent] = [];
        graph[parent].push(child);

        childSet.add(child);
    }

    return { graph, childSet };
}

// 🔥 GET ALL NODES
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

// 🔥 GROUP CONNECTED COMPONENTS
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

        // reverse links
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

// 🔥 FIND ROOT PER COMPONENT
function findRoot(component, graph) {
    const childSet = new Set();

    for (let node of component) {
        for (let child of graph[node] || []) {
            childSet.add(child);
        }
    }

    const roots = component.filter(n => !childSet.has(n));

    if (roots.length > 0) return roots.sort()[0];

    // cycle case → smallest node
    return component.sort()[0];
}

// 🔁 cycle detection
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

// 🌳 tree
function buildTree(node, graph) {
    let obj = {};
    for (let child of graph[node] || []) {
        obj[child] = buildTree(child, graph);
    }
    return obj;
}

// 📏 depth
function getDepth(node, graph) {
    if (!graph[node] || graph[node].length === 0) return 1;

    let max = 0;
    for (let child of graph[node]) {
        max = Math.max(max, getDepth(child, graph));
    }
    return max + 1;
}

module.exports = {
    processEdges,
    buildGraph,
    getComponents,
    findRoot,
    hasCycle,
    buildTree,
    getDepth
};