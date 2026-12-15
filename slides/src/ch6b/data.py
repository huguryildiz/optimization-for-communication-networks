"""Data of the Ch. 6b deck: the examples of site module M7 (build/src/77_labs_m7.js, NET7.DATA),
plus the extra examples of the deck. check_ch6b.py compares the site examples with the site data."""
INF = None

# Section 1: four nodes, five inner arcs [tail, head, lower, upper (None = inf), cost];
# outside arcs: traffic enters at A, leaves at C and D (node, 'in'/'out', lower, upper, cost)
F4 = dict(nodes={'A': (150, 135), 'B': (150, 370), 'C': (470, 135), 'D': (470, 370)},
          arcs=[('A', 'B', 0, INF, 0), ('A', 'C', 0, 6, 0), ('A', 'D', 0, 3, 2.5), ('B', 'D', 4, INF, 3.7), ('C', 'D', 0, INF, 0.5)],
          ext=[('A', 'in', 0, 12, 5), ('C', 'out', 0, 4, -6), ('D', 'out', 8, 8, 0)],
          opt={'AB': 4, 'AC': 6, 'AD': 0, 'BD': 4, 'CD': 4}, xopt={'A': 10, 'C': 2, 'D': 8}, z=54.8,
          half=dict(opt={'AB': 4.5, 'AC': 6, 'AD': 0, 'BD': 4.5, 'CD': 3.5}, xopt={'A': 10.5, 'C': 2.5, 'D': 8}, z=55.9))

# Section 3: transportation, gateways A, B, C; cells D, E, F; None = no link
TP3 = dict(src=['A', 'B', 'C'], dst=['D', 'E', 'F'], s=[5, 3, 3], d=[3, 3, 3],
           c=[[3, 1, INF], [4, 2, 4], [INF, 3, 3]],
           x=[[2, 3, 0], [1, 0, 0], [0, 0, 3]], x2=[[3, 2, 0], [0, 1, 0], [0, 0, 3]], z=22)

# Section 4: assignment, transmitters A..D to channels 1..4, None = not allowed
A44 = dict(src=['A', 'B', 'C', 'D'], dst=['1', '2', '3', '4'],
           c=[[INF, 9, 7, 13], [16, 13, 8, INF], [10, INF, 6, 15], [11, INF, 13, 17]],
           perm=[3, 1, 2, 0], perm2=[1, 2, 3, 0], z=43)

# Section 5: transshipment, arcs [tail, head, capacity, cost], node balances
TS8 = dict(nodes={'A': (110, 80), 'B': (110, 235), 'C': (110, 390), 'D': (350, 158), 'E': (350, 312),
                  'F': (590, 80), 'G': (590, 235), 'H': (590, 390)},
           arcs=[('A', 'B', 5, 1), ('A', 'D', 20, 3), ('A', 'F', 25, 6), ('B', 'D', 10, 2), ('B', 'E', 15, 3), ('C', 'E', 10, 2),
                 ('C', 'H', 25, 5), ('D', 'F', 15, 2), ('D', 'G', 20, 3), ('E', 'G', 15, 2), ('E', 'H', 20, 3), ('G', 'F', 20, 1)],
           b={'A': 20, 'B': 25, 'C': 15, 'D': 0, 'E': 0, 'F': -10, 'G': -20, 'H': -30},
           opt={'AB': 0, 'AD': 20, 'AF': 0, 'BD': 10, 'BE': 15, 'CE': 0, 'CH': 15, 'DF': 10, 'DG': 20, 'EG': 0, 'EH': 15, 'GF': 0}, z=325,
           pi={'A': 4, 'B': 3, 'C': 1, 'D': 0, 'E': -1, 'F': -2, 'G': -3, 'H': -4})

# Section 6: the 5 x 5 grid; node k in row (k-1)//5, column (k-1)%5.
# H[r][c]: link k -- k+1, V[c][r]: link k -- k+5
def grid_edges(H, V):
    E = []
    for r in range(5):
        for c in range(4): E.append((5 * r + c + 1, 5 * r + c + 2, H[r][c]))
    for c in range(5):
        for r in range(4): E.append((5 * r + c + 1, 5 * r + c + 6, V[c][r]))
    return E
W1 = grid_edges([[2, 5, 3, 6], [1, 7, 9, 1], [9, 3, 6, 3], [5, 6, 9, 6], [9, 9, 7, 4]],
                [[6, 8, 9, 9], [4, 9, 7, 8], [7, 4, 6, 8], [8, 6, 8, 5], [5, 3, 4, 5]])
W2 = grid_edges([[6, 7, 2, 2], [9, 1, 7, 2], [9, 1, 4, 7], [1, 3, 7, 9], [9, 3, 2, 4]],
                [[3, 4, 7, 9], [1, 2, 2, 5], [9, 7, 1, 3], [6, 4, 1, 2], [1, 2, 4, 5]])
GRID_POS = {k: (60 + 130 * ((k - 1) % 5), 40 + 90 * ((k - 1) // 5)) for k in range(1, 26)}
ROUTE = [1, 2, 3, 4, 9, 10, 15, 20, 25]; ROUTE_LEN = 31
WRONG_ROUTE = [1, 6, 7, 8, 9, 14, 19, 24, 25]                 # the route that costs 46
DIST = [0, 2, 7, 10, 16, 6, 6, 13, 18, 19, 14, 15, 17, 23, 22, 23, 22, 23, 31, 26, 32, 30, 31, 35, 31]
TREE = ['1-2', '1-6', '2-7', '3-4', '4-5', '5-10', '6-11', '7-8', '7-12', '9-10', '9-14', '10-15', '12-13', '12-17',
        '13-18', '14-19', '15-20', '16-17', '16-21', '18-23', '19-24', '22-23', '23-24', '24-25']; TREE_W = 63
FLOW = {'1-2': 6, '2-3': 5, '3-4': 1, '4-5': 1, '1-6': 3, '2-7': 1, '3-8': 4, '5-10': 1, '7-8': 1, '6-11': 3, '8-13': 5, '10-15': 1,
        '11-12': 2, '13-14': 4, '14-15': 3, '11-16': 1, '12-17': 2, '13-18': 1, '14-19': 1, '15-20': 4, '16-17': 1, '17-18': 1,
        '18-19': 2, '19-20': 1, '17-22': 2, '19-24': 2, '20-25': 5, '22-23': 2, '23-24': 2, '24-25': 4}; FLOW_V = 9
PATHS = [([1, 2, 3, 4, 5, 10, 15, 20, 25], 1), ([1, 2, 3, 8, 13, 14, 15, 20, 25], 3), ([1, 2, 3, 8, 13, 14, 19, 20, 25], 1),
         ([1, 2, 7, 8, 13, 18, 19, 24, 25], 1), ([1, 6, 11, 12, 17, 18, 19, 24, 25], 1), ([1, 6, 11, 12, 17, 22, 23, 24, 25], 1),
         ([1, 6, 11, 16, 17, 22, 23, 24, 25], 1)]

# side constraint: two parallel links s -> t, cost 1 and 3, delay 4 and 1, budget 2
SIDE = dict(cost=[1, 3], delay=[4, 1], budget=2, x=['1/3', '2/3'], z='7/3')
