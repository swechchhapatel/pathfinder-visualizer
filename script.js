// ==================== NODE CLASS ====================
// Represents each cell in the grid with all necessary state
class Node {
  constructor(row, col) {
    this.row = row;
    this.col = col;
    this.isStart = false;
    this.isEnd = false;
    this.isBarrier = false;
    this.isVisited = false;
    this.isPath = false;
    this.distance = Infinity;  // For Dijkstra/BFS
    this.gScore = Infinity;    // For A*
    this.fScore = Infinity;    // For A*
    this.previous = null;      // To reconstruct path
    this.neighbors = [];       // Adjacent nodes
  }

  // Reset node to default state (keeps barriers)
  reset() {
    this.isVisited = false;
    this.isPath = false;
    this.distance = Infinity;
    this.gScore = Infinity;
    this.fScore = Infinity;
    this.previous = null;
  }

  // Full reset including barrier status
  fullReset() {
    this.reset();
    this.isStart = false;
    this.isEnd = false;
    this.isBarrier = false;
  }

  // Calculate and store neighbors (4-directional movement)
  updateNeighbors(grid, rows, cols) {
    this.neighbors = [];
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    
    for (const [dr, dc] of directions) {
      const newRow = this.row + dr;
      const newCol = this.col + dc;
      
      if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols) {
        const neighbor = grid[newRow][newCol];
        if (!neighbor.isBarrier) {
          this.neighbors.push(neighbor);
        }
      }
    }
  }
}

// ==================== HEURISTIC FUNCTION ====================
// Manhattan Distance: |x1 - x2| + |y1 - y2|
// Used by A* algorithm to estimate distance to goal
function manhattanDistance(node1, node2) {
  return Math.abs(node1.row - node2.row) + Math.abs(node1.col - node2.col);
}

// ==================== PATHFINDING ALGORITHMS ====================

// BFS - Breadth-First Search
// Explores all neighbors at current depth before moving deeper
// Guarantees shortest path in unweighted graphs
async function bfs(grid, start, end, visualize) {
  const queue = [start];
  start.distance = 0;
  start.isVisited = true;
  
  while (queue.length > 0) {
    const current = queue.shift();
    
    if (current === end) return true;
    
    await visualize(current);
    
    for (const neighbor of current.neighbors) {
      if (!neighbor.isVisited) {
        neighbor.isVisited = true;
        neighbor.distance = current.distance + 1;
        neighbor.previous = current;
        queue.push(neighbor);
      }
    }
  }
  return false;
}

// DFS - Depth-First Search
// Explores as far as possible along each branch before backtracking
// Does NOT guarantee shortest path
async function dfs(grid, start, end, visualize) {
  const stack = [start];
  start.isVisited = true;
  
  while (stack.length > 0) {
    const current = stack.pop();
    
    if (current === end) return true;
    
    await visualize(current);
    
    for (const neighbor of current.neighbors) {
      if (!neighbor.isVisited) {
        neighbor.isVisited = true;
        neighbor.previous = current;
        stack.push(neighbor);
      }
    }
  }
  return false;
}

// Dijkstra's Algorithm
// Finds shortest path by always exploring the node with smallest distance
// Works with weighted graphs (all weights = 1 here)
async function dijkstra(grid, start, end, visualize) {
  const unvisited = [];
  start.distance = 0;
  
  // Add all nodes to unvisited set
  for (const row of grid) {
    for (const node of row) {
      if (!node.isBarrier) {
        unvisited.push(node);
      }
    }
  }
  
  while (unvisited.length > 0) {
    // Sort by distance and get minimum
    unvisited.sort((a, b) => a.distance - b.distance);
    const current = unvisited.shift();
    
    // Skip if unreachable
    if (current.distance === Infinity) return false;
    
    current.isVisited = true;
    
    if (current === end) return true;
    
    await visualize(current);
    
    // Update distances to neighbors
    for (const neighbor of current.neighbors) {
      if (!neighbor.isVisited) {
        const newDist = current.distance + 1;
        if (newDist < neighbor.distance) {
          neighbor.distance = newDist;
          neighbor.previous = current;
        }
      }
    }
  }
  return false;
}

// A* Search Algorithm
// Uses heuristic to guide search toward goal
// Combines actual distance (g) with estimated remaining distance (h)
async function astar(grid, start, end, visualize) {
  const openSet = [start];
  const closedSet = new Set();
  
  start.gScore = 0;
  start.fScore = manhattanDistance(start, end);
  
  while (openSet.length > 0) {
    // Get node with lowest fScore
    openSet.sort((a, b) => a.fScore - b.fScore);
    const current = openSet.shift();
    
    if (current === end) return true;
    
    closedSet.add(current);
    current.isVisited = true;
    
    await visualize(current);
    
    for (const neighbor of current.neighbors) {
      if (closedSet.has(neighbor)) continue;
      
      const tentativeG = current.gScore + 1;
      
      if (tentativeG < neighbor.gScore) {
        neighbor.previous = current;
        neighbor.gScore = tentativeG;
        neighbor.fScore = tentativeG + manhattanDistance(neighbor, end);
        
        if (!openSet.includes(neighbor)) {
          openSet.push(neighbor);
        }
      }
    }
  }
  return false;
}

// ==================== MAIN APPLICATION ====================
class PathfindingVisualizer {
  constructor() {
    this.gridSize = 25;
    this.grid = [];
    this.startNode = null;
    this.endNode = null;
    this.isRunning = false;
    this.isDrawing = false;
    this.clickCount = 0;
    this.nodesVisited = 0;
    
    this.initializeElements();
    this.createGrid();
    this.attachEventListeners();
  }

  // Cache DOM elements
  initializeElements() {
    this.gridElement = document.getElementById('grid');
    this.algorithmSelect = document.getElementById('algorithm');
    this.speedSlider = document.getElementById('speed');
    this.gridSizeSelect = document.getElementById('gridSize');
    this.startBtn = document.getElementById('startBtn');
    this.clearPathBtn = document.getElementById('clearPath');
    this.resetBtn = document.getElementById('resetBtn');
    this.mazeBtn = document.getElementById('mazeBtn');
    this.nodesVisitedEl = document.getElementById('nodesVisited');
    this.pathLengthEl = document.getElementById('pathLength');
    this.timeTakenEl = document.getElementById('timeTaken');
  }

  // Create the grid of nodes
  createGrid() {
    this.grid = [];
    this.startNode = null;
    this.endNode = null;
    this.clickCount = 0;
    this.gridElement.innerHTML = '';
    this.gridElement.style.gridTemplateColumns = `repeat(${this.gridSize}, 22px)`;
    
    for (let row = 0; row < this.gridSize; row++) {
      const gridRow = [];
      for (let col = 0; col < this.gridSize; col++) {
        const node = new Node(row, col);
        gridRow.push(node);
        
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = row;
        cell.dataset.col = col;
        this.gridElement.appendChild(cell);
      }
      this.grid.push(gridRow);
    }
    
    this.updateNeighbors();
    this.updateStats(0, 0, 0);
  }

  // Update all node neighbors
  updateNeighbors() {
    for (const row of this.grid) {
      for (const node of row) {
        node.updateNeighbors(this.grid, this.gridSize, this.gridSize);
      }
    }
  }

  // Attach all event listeners
  attachEventListeners() {
    // Grid interactions
    this.gridElement.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    this.gridElement.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.gridElement.addEventListener('mouseup', () => this.isDrawing = false);
    this.gridElement.addEventListener('mouseleave', () => this.isDrawing = false);
    
    // Touch support
    this.gridElement.addEventListener('touchstart', (e) => this.handleTouch(e));
    this.gridElement.addEventListener('touchmove', (e) => this.handleTouch(e));
    
    // Buttons
    this.startBtn.addEventListener('click', () => this.startVisualization());
    this.clearPathBtn.addEventListener('click', () => this.clearPath());
    this.resetBtn.addEventListener('click', () => this.resetAll());
    this.mazeBtn.addEventListener('click', () => this.generateMaze());
    
    // Grid size change
    this.gridSizeSelect.addEventListener('change', (e) => {
      this.gridSize = parseInt(e.target.value);
      this.createGrid();
    });
  }

  // Handle mouse down on grid
  handleMouseDown(e) {
    if (this.isRunning) return;
    const cell = e.target;
    if (!cell.classList.contains('cell')) return;
    
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    const node = this.grid[row][col];
    
    // First click = start, second = end, then barriers
    if (!this.startNode && !node.isEnd) {
      this.setStart(node, cell);
    } else if (!this.endNode && !node.isStart) {
      this.setEnd(node, cell);
    } else if (!node.isStart && !node.isEnd) {
      this.isDrawing = true;
      this.toggleBarrier(node, cell);
    }
  }

  // Handle mouse move for drawing barriers
  handleMouseMove(e) {
    if (!this.isDrawing || this.isRunning) return;
    const cell = e.target;
    if (!cell.classList.contains('cell')) return;
    
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    const node = this.grid[row][col];
    
    if (!node.isStart && !node.isEnd && !node.isBarrier) {
      this.toggleBarrier(node, cell);
    }
  }

  // Handle touch events
  handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const cell = document.elementFromPoint(touch.clientX, touch.clientY);
    if (cell && cell.classList.contains('cell')) {
      this.handleMouseDown({ target: cell });
    }
  }

  // Set start node
  setStart(node, cell) {
    node.isStart = true;
    this.startNode = node;
    cell.classList.add('start');
  }

  // Set end node
  setEnd(node, cell) {
    node.isEnd = true;
    this.endNode = node;
    cell.classList.add('end');
  }

  // Toggle barrier state
  toggleBarrier(node, cell) {
    node.isBarrier = !node.isBarrier;
    cell.classList.toggle('barrier');
    this.updateNeighbors();
  }

  // Start the pathfinding visualization
  async startVisualization() {
    if (this.isRunning) return;
    if (!this.startNode || !this.endNode) {
      alert('Please set both start and end points!');
      return;
    }
    
    this.isRunning = true;
    this.startBtn.disabled = true;
    this.clearPath();
    this.nodesVisited = 0;
    
    const startTime = performance.now();
    const algorithm = this.algorithmSelect.value;
    
    // Visualization callback
    const visualize = async (node) => {
      if (!node.isStart && !node.isEnd) {
        this.nodesVisited++;
        const cell = this.getCell(node.row, node.col);
        cell.classList.add('visited');
        this.nodesVisitedEl.textContent = this.nodesVisited;
      }
      await this.delay();
    };
    
    // Run selected algorithm
    let found = false;
    switch (algorithm) {
      case 'bfs':
        found = await bfs(this.grid, this.startNode, this.endNode, visualize);
        break;
      case 'dfs':
        found = await dfs(this.grid, this.startNode, this.endNode, visualize);
        break;
      case 'dijkstra':
        found = await dijkstra(this.grid, this.startNode, this.endNode, visualize);
        break;
      case 'astar':
        found = await astar(this.grid, this.startNode, this.endNode, visualize);
        break;
    }
    
    const endTime = performance.now();
    
    if (found) {
      await this.reconstructPath();
    } else {
      alert('No path found!');
    }
    
    this.timeTakenEl.textContent = `${Math.round(endTime - startTime)}ms`;
    this.isRunning = false;
    this.startBtn.disabled = false;
  }

  // Reconstruct and visualize the path
  async reconstructPath() {
    const path = [];
    let current = this.endNode;
    
    while (current.previous) {
      path.unshift(current);
      current = current.previous;
    }
    
    this.pathLengthEl.textContent = path.length;
    
    for (const node of path) {
      if (!node.isEnd) {
        const cell = this.getCell(node.row, node.col);
        cell.classList.remove('visited');
        cell.classList.add('path');
        node.isPath = true;
      }
      await this.delay();
    }
  }

  // Clear only the path visualization
  clearPath() {
    for (const row of this.grid) {
      for (const node of row) {
        node.reset();
        const cell = this.getCell(node.row, node.col);
        cell.classList.remove('visited', 'path', 'current');
      }
    }
    this.updateStats(0, 0, 0);
  }

  // Full reset of the grid
  resetAll() {
    if (this.isRunning) return;
    this.createGrid();
  }

  // Generate a random maze using recursive division
  generateMaze() {
    if (this.isRunning) return;
    this.createGrid();
    
    // Set start and end
    const startCell = this.getCell(1, 1);
    const endCell = this.getCell(this.gridSize - 2, this.gridSize - 2);
    this.setStart(this.grid[1][1], startCell);
    this.setEnd(this.grid[this.gridSize - 2][this.gridSize - 2], endCell);
    
    // Add random barriers
    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const node = this.grid[row][col];
        if (!node.isStart && !node.isEnd && Math.random() < 0.3) {
          const cell = this.getCell(row, col);
          node.isBarrier = true;
          cell.classList.add('barrier');
        }
      }
    }
    
    this.updateNeighbors();
  }

  // Get cell element by position
  getCell(row, col) {
    return this.gridElement.children[row * this.gridSize + col];
  }

  // Delay based on speed slider
  delay() {
    const speed = 101 - this.speedSlider.value;
    return new Promise(resolve => setTimeout(resolve, speed));
  }

  // Update statistics display
  updateStats(visited, pathLen, time) {
    this.nodesVisitedEl.textContent = visited;
    this.pathLengthEl.textContent = pathLen;
    this.timeTakenEl.textContent = `${time}ms`;
  }
}

// Initialize the application
const app = new PathfindingVisualizer();

