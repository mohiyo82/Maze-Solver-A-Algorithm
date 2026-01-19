from flask import Flask, request, jsonify, render_template
import heapq

app = Flask(__name__)

# A* helper structures
class Node:
    def __init__(self, position, g, h, parent=None):
        self.position = position  # (r, c)
        self.g = g  # cost from start
        self.h = h  # heuristic to goal
        self.f = g + h
        self.parent = parent

    def __lt__(self, other):
        return self.f < other.f

def heuristic(a, b):
    # Manhattan distance (grid)
    return abs(a[0]-b[0]) + abs(a[1]-b[1])

def astar(grid, start, goal):
    rows = len(grid)
    cols = len(grid[0])
    open_heap = []
    start_node = Node(start, 0, heuristic(start, goal))
    heapq.heappush(open_heap, (start_node.f, start_node))
    open_set = {start: start_node.f}
    closed_set = set()

    while open_heap:
        _, current = heapq.heappop(open_heap)
        if current.position == goal:
            # reconstruct path
            path = []
            node = current
            while node:
                path.append(node.position)
                node = node.parent
            path.reverse()
            return path

        closed_set.add(current.position)

        r, c = current.position
        neighbors = [
            (r-1, c), (r+1, c),
            (r, c-1), (r, c+1)
        ]
        for nr, nc in neighbors:
            if 0 <= nr < rows and 0 <= nc < cols:
                if grid[nr][nc] == 1:
                    # wall
                    continue
                if (nr, nc) in closed_set:
                    continue
                tentative_g = current.g + 1  # cost between adjacent is 1
                h = heuristic((nr, nc), goal)
                neighbor_node = Node((nr, nc), tentative_g, h, current)

                # If position already in open_set with lower f, skip pushing
                if (nr, nc) in open_set and open_set[(nr, nc)] <= neighbor_node.f:
                    continue

                open_set[(nr, nc)] = neighbor_node.f
                heapq.heappush(open_heap, (neighbor_node.f, neighbor_node))

    # no path
    return None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/solve', methods=['POST'])
def solve():
    # Expect JSON:
    # {
    #   "grid": [[0,1,0,...], ...],  # 0 empty, 1 wall
    #   "start": [r, c],
    #   "end": [r, c]
    # }
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "error": "No JSON received"}), 400

    grid = data.get('grid')
    start = tuple(data.get('start', []))
    end = tuple(data.get('end', []))

    # basic validation
    if not grid or len(grid) == 0:
        return jsonify({"success": False, "error": "Empty grid"}), 400
    rows = len(grid)
    cols = len(grid[0])
    if not (0 <= start[0] < rows and 0 <= start[1] < cols):
        return jsonify({"success": False, "error": "Invalid start"}), 400
    if not (0 <= end[0] < rows and 0 <= end[1] < cols):
        return jsonify({"success": False, "error": "Invalid end"}), 400
    if grid[start[0]][start[1]] == 1 or grid[end[0]][end[1]] == 1:
        return jsonify({"success": False, "error": "Start or end is a wall"}), 400

    path = astar(grid, start, end)
    if path is None:
        return jsonify({"success": False, "error": "No path found"})
    else:
        # return path as list of [r, c]
        return jsonify({"success": True, "path": path})

if __name__ == '__main__':
    app.run(debug=True)
