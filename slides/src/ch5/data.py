"""Data of every example on the Ch. 5 slides. The site examples keep the site's numbers
(build/src/86_scenes_m5.js); the extra examples are the deck's own. check_ch5.py re-derives all of it."""
from fractions import Fraction as F

# ---------------------------------------------------------------- rounding (site 5.1)
RND = dict(c=[1, 5], A=[[1, 10], [1, 0]], b=[20, 2])          # max x1 + 5x2, x1 + 10x2 <= 20, x1 <= 2
RND_LP = ((F(2), F(9, 5)), F(11))
RND_INT = ((0, 2), 10)
# extra rounding example: max 4x1 + 5x2, 3x1 + 4x2 <= 16, x1 <= 3
RN2 = dict(c=[4, 5], A=[[3, 4], [1, 0]], b=[16, 3])
RN2_LP = ((F(3), F(7, 4)), F(83, 4))
RN2_INT = ((0, 4), 20)

# ---------------------------------------------------------------- channel assignment (site 5.2)
RAD = 'ABCD'
ASG = [[9, 5, 4, 5], [4, 3, 5, 6], [3, 1, 3, 2], [2, 4, 2, 6]]    # ASG[radio][channel]
# creation order: id, parent, fixed radios, relaxed choice, bound, how it ends
ASGT = [
    (0, None, '', 'DCDC', 7, 'bud'), (1, 0, 'A', 'ACDC', 14, 'bound'), (2, 0, 'B', 'BCDC', 9, 'bud'),
    (3, 0, 'C', 'CBDA', 13, 'feasible'), (4, 0, 'D', 'DCCC', 8, 'bud'), (5, 4, 'DA', 'DACC', 12, 'bound'),
    (6, 4, 'DB', 'DBCC', 10, 'bud'), (7, 4, 'DC', 'DCAA', 12, 'bound'), (8, 2, 'BA', 'BADC', 13, 'bound'),
    (9, 2, 'BC', 'BCDA', 12, 'feasible'), (10, 2, 'BD', 'BDCC', 13, 'bound'), (11, 6, 'DBA', 'DBAC', 11, 'feasible'),
    (12, 6, 'DBC', 'DBCA', 13, 'bound')]
ASG_OPT = ('DBAC', 11)
# extra: three radios, three channels
AS3 = [[4, 6, 5], [3, 9, 6], [2, 7, 9]]
AS3T = [(0, None, '', 'CAA', 13, 'bud'), (1, 0, 'A', 'ACB', 17, 'feasible'), (2, 0, 'B', 'BAA', 14, 'bound'),
        (3, 0, 'C', 'CAA', 13, 'bud'), (4, 3, 'CA', 'CAB', 14, 'feasible'), (5, 3, 'CB', 'CBA', 16, 'bound')]
AS3_OPT = ('CAB', 14)

# ---------------------------------------------------------------- Balas (site 5.3)
BAL = dict(c=[3, 5, 6, 9, 10, 10], A=[[-2, 6, -3, 4, 1, -2], [-5, -3, 1, 3, -2, 1], [5, -1, 4, -2, 2, -1]], b=[2, -2, 3])
# id, parent, fixed, proposal, bound, rows broken, how it ends, impossible row
BALT = [
    (0, None, '', '000000', 0, [1, 3], 'bud', None), (1, 0, '1', '100000', 3, [1, 2], 'bud', None),
    (2, 0, '0', '010000', 5, [2, 3], 'bud', None), (3, 1, '11', '110000', 8, [2], 'impossible', 2),
    (4, 1, '10', '101000', 9, [1, 2], 'bud', None), (5, 4, '101', '101000', 9, [1, 2], 'impossible', 1),
    (6, 4, '100', '100100', 12, [], 'feasible', None), (7, 2, '01', '010000', 5, [2, 3], 'bud', None),
    (8, 2, '00', '001000', 6, [1], 'bud', None), (9, 7, '011', '011000', 11, [], 'feasible', None),
    (10, 7, '010', '010100', 14, [3], 'bound', None), (11, 8, '001', '001000', 6, [1], 'bud', None),
    (12, 8, '000', '000100', 9, [3], 'impossible', 3), (13, 11, '0011', '001100', 15, [1, 3], 'bound', None),
    (14, 11, '0010', '001010', 16, [1], 'bound', None)]
BAL_OPT = ((0, 1, 1, 0, 0, 0), 11)
# extra: conversion of max 4x1 + x2 - 3x3, 2x1 + x2 + 3x3 <= 3, x1 - x2 + 2x3 >= 1 into Balas form
CNV = dict(c=[4, 1, -3], A=[[2, 1, 3], [1, -1, 2]], rel=['<=', '>='], b=[3, 1])
CNV_B = dict(c=[1, 3, 4], A=[[1, -3, 2], [1, 2, -1]], b=[0, 1], const=-5)   # u1 = 1 - x2, u2 = x3, u3 = 1 - x1
CNV_OPT = ((1, 0, 0), 4)
# extra: a four-variable Balas run
BL4 = dict(c=[1, 3, 4, 7], A=[[-1, 2, 4, -1], [4, 1, 1, -2]], b=[2, 3])
BL4T = [
    (0, None, '', '0000', 0, [1, 2], 'bud', None), (1, 0, '1', '1000', 1, [1], 'bud', None),
    (2, 0, '0', '0100', 3, [2], 'impossible', 2), (3, 1, '11', '1100', 4, [1], 'bud', None),
    (4, 1, '10', '1010', 5, [], 'feasible', None), (5, 3, '111', '1110', 8, [], 'feasible', None),
    (6, 3, '110', '1101', 11, [1], 'bound', None)]
BL4_OPT = ((1, 0, 1, 0), 5)

# ---------------------------------------------------------------- Dakin (site 5.4)
DAK = dict(c=[8, 5], A=[[1, 1], [9, 5]], b=[6, 45])
# number, parent number, added bound (var 0/1, '<=' or '>=', value), z, x, how it ends
DAKT = [
    (1, None, None, F(165, 4), (F(15, 4), F(9, 4)), 'branch x1'),
    (2, 1, (0, '<=', 3), F(39), (F(3), F(3)), 'integral'),
    (3, 1, (0, '>=', 4), F(41), (F(4), F(9, 5)), 'branch x2'),
    (4, 3, (1, '<=', 1), F(365, 9), (F(40, 9), F(1)), 'branch x1'),
    (5, 3, (1, '>=', 2), None, None, 'infeasible'),
    (6, 4, (0, '<=', 4), F(37), (F(4), F(1)), 'bound'),
    (7, 4, (0, '>=', 5), F(40), (F(5), F(0)), 'integral')]
DAK_OPT = ((5, 0), 40)
DFS_ORDER = [1, 2, 3, 4, 6, 7, 5]
# extra: Dakin on the rounding model
RDT = [(1, None, None, F(11), (F(2), F(9, 5)), 'branch x2'),
       (2, 1, (1, '<=', 1), F(7), (F(2), F(1)), 'integral'),
       (3, 1, (1, '>=', 2), F(10), (F(0), F(2)), 'integral')]

# ---------------------------------------------------------------- modelling (site 5.5)
EO = dict(rows=[([1, 1], 4), ([1, F(3, 2)], 6)], box=(6, 4), M=6)
EO2 = dict(c=[2, 3], box=4, M=3, opt=((1, 4), 14), other=((4, 1), 11))   # x1 <= 1 or x2 <= 1, 0 <= x <= 4
KN = dict(rows=[([1, 0], 3), ([0, 1], 2), ([1, 1], 4)], box=5, k=2, M=[2, 3, 6], opt=((3, 2), 5))
DISC = dict(vals=[F(1, 2), 1, 2])
DISC2 = dict(gain=3, need=F(5, 2), opt=1)            # min p, 3p >= 2.5, p in {0.5, 1, 2}
FC = dict(K=[20, 32], c=[3, 2], cap=10, d=9, opt=((9, 0), (1, 0), 47), lp=45)
