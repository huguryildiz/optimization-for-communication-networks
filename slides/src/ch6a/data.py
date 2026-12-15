"""Graphs of the Ch. 6a deck: the same data as site module M6 (build/src/76_labs_m6.js).
Node positions are the site's layout, in a 640 x 440 box."""

# the running graph: undirected, weights are link delays in ms (also link costs in Section 3)
R8 = dict(nodes={'A': (50, 220), 'B': (180, 85), 'C': (190, 360), 'D': (310, 220), 'E': (350, 385),
                 'F': (450, 85), 'G': (480, 300), 'H': (600, 200)},
          edges=[('A', 'B', 3), ('A', 'C', 2), ('A', 'D', 5), ('B', 'D', 2), ('B', 'F', 13), ('C', 'D', 2), ('C', 'E', 5),
                 ('D', 'E', 4), ('D', 'F', 6), ('D', 'G', 3), ('E', 'G', 6), ('F', 'G', 2), ('F', 'H', 3), ('G', 'H', 6)])
# the second shortest-route example
R7 = dict(nodes={'A': (50, 200), 'B': (200, 70), 'C': (210, 370), 'D': (370, 95), 'E': (400, 330), 'F': (560, 150), 'G': (590, 330)},
          edges=[('A', 'B', 4), ('A', 'C', 2), ('B', 'C', 1), ('B', 'D', 5), ('C', 'D', 8), ('C', 'E', 10), ('D', 'E', 2),
                 ('D', 'F', 6), ('E', 'F', 3), ('E', 'G', 5), ('F', 'G', 1)])
# the second spanning-tree example
T8 = dict(nodes={'A': (50, 220), 'B': (180, 80), 'C': (190, 370), 'D': (330, 80), 'E': (350, 290), 'F': (480, 100),
                 'G': (500, 300), 'H': (600, 190)},
          edges=[('A', 'B', 4), ('A', 'C', 7), ('B', 'C', 3), ('B', 'D', 6), ('C', 'E', 5), ('D', 'E', 2), ('D', 'F', 8),
                 ('E', 'F', 4), ('E', 'G', 9), ('F', 'G', 3), ('F', 'H', 7), ('G', 'H', 2)])
# the running network: directed, capacities in Gb/s
F7 = dict(nodes={'A': (50, 220), 'B': (190, 80), 'C': (190, 370), 'D': (330, 220), 'E': (470, 80), 'F': (470, 370), 'G': (600, 220)},
          arcs=[('A', 'B', 5), ('A', 'C', 4), ('A', 'D', 8), ('B', 'D', 1), ('B', 'E', 3), ('E', 'B', 2), ('D', 'C', 3),
                ('C', 'F', 5), ('D', 'E', 4), ('D', 'F', 6), ('E', 'F', 1), ('F', 'E', 1), ('E', 'G', 10), ('F', 'G', 6), ('G', 'F', 1)])
# the second maximum-flow example: a diamond of nine nodes
F9 = dict(nodes={'A': (50, 220), 'B': (185, 130), 'C': (185, 310), 'D': (320, 40), 'E': (320, 220), 'F': (320, 400),
                 'G': (455, 130), 'H': (455, 310), 'T': (590, 220)},
          arcs=[('A', 'B', 6), ('A', 'C', 7), ('B', 'D', 4), ('B', 'E', 5), ('C', 'E', 3), ('C', 'F', 4), ('D', 'G', 3),
                ('E', 'G', 5), ('E', 'H', 4), ('F', 'H', 3), ('G', 'T', 4), ('H', 'T', 5)])
# four nodes, every link carries one unit either way
U4 = dict(nodes={'A': (70, 220), 'C': (320, 80), 'D': (320, 360), 'B': (570, 220)},
          edges=[('A', 'C', 1), ('A', 'D', 1), ('C', 'D', 1), ('C', 'B', 1), ('D', 'B', 1)])
# a graph and a digraph on five nodes
K5G = dict(nodes={'A': (60, 190), 'B': (290, 60), 'C': (480, 180), 'D': (250, 380), 'E': (580, 360)},
           edges=[('A', 'B', 0), ('A', 'C', 0), ('A', 'D', 0), ('B', 'C', 0), ('C', 'D', 0), ('C', 'E', 0), ('D', 'E', 0)])
K5D = dict(nodes={'A': (70, 90), 'B': (320, 90), 'C': (570, 90), 'D': (170, 350), 'E': (460, 350)},
           arcs=[('A', 'B', 0), ('C', 'B', 0), ('B', 'D', 0), ('B', 'E', 0), ('D', 'A', 0), ('D', 'E', 0), ('E', 'C', 0)])
# a grid of six sites
GRID = dict(nodes={'A': (110, 110), 'B': (320, 110), 'C': (530, 110), 'D': (110, 330), 'E': (320, 330), 'F': (530, 330)},
            edges=[('A', 'B', 0), ('B', 'C', 0), ('A', 'D', 0), ('B', 'E', 0), ('C', 'F', 0), ('D', 'E', 0), ('E', 'F', 0)])
# a negative arc weight
NEG = dict(nodes={'A': (80, 300), 'C': (320, 90), 'B': (560, 300)}, arcs=[('A', 'B', 2), ('A', 'C', 3), ('C', 'B', -2)])
# nine sites of a city: straight-line tree (km) and road tree (km), from the site
ANK_GEO = {'Sincan': (39.9557, 32.5727), 'Umitkoy': (39.8978, 32.6966), 'Cayyolu': (39.8808, 32.7095), 'Bilkent': (39.8675, 32.7426),
           'ODTU': (39.8882, 32.7842), 'Golbasi': (39.7950, 32.8100), 'Kizilay': (39.9208, 32.8540), 'Kecioren': (39.9779, 32.8679),
           'Mamak': (39.9560, 32.9230)}
ANK_TREE = [('Cayyolu', 'Umitkoy', 2.19), ('Bilkent', 'Cayyolu', 3.19), ('ODTU', 'Bilkent', 4.23), ('Kecioren', 'Mamak', 5.29),
            ('Kizilay', 'Kecioren', 6.46), ('Kizilay', 'ODTU', 6.97), ('Bilkent', 'Golbasi', 9.91), ('Umitkoy', 'Sincan', 12.37)]
ANK_ROAD = [('Cayyolu', 'Umitkoy', 2.73), ('Bilkent', 'Cayyolu', 5.53), ('Kecioren', 'Mamak', 6.29), ('Kizilay', 'Kecioren', 7.46),
            ('ODTU', 'Bilkent', 7.74), ('Kizilay', 'ODTU', 9.52), ('ODTU', 'Golbasi', 14.66), ('Umitkoy', 'Sincan', 15.94)]
ANK_ALT = ('ODTU', 'Golbasi', 10.59)

# augmenting paths of the two flow examples, in the order of the worked runs
PATHS7 = ['ADEG', 'ABEG', 'ACFG', 'ADFG', 'ADFEG']
PATHS9 = ['ABDGT', 'ABEGT', 'ABEHT', 'ACEHT', 'ACFHT']
