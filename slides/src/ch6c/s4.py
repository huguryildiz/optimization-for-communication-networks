"""Ch. 6c slides: Section 4 (extensions) and the chapter summary."""
from kit import *
import figs
from figs import R, BAL, RING1, num
import data as d
from s12 import two, li, tbl, L, E21, n4, EB

S4 = 'Extensions'
ZT, ZM = R['total']['z'], R['minmax']['z']

def sec4():
    out = [opener(4, S4, p='109')]
    out.append(slide(S4, 'Beyond the five objectives', stage(
        tbl(['Model', 'What it adds'], [
            ['fairness-aware routing', 'balance energy or rate across nodes, then optimize a second goal'],
            ['energy–delay trade-off', 'least energy under a hop limit, or hops plus a weight times the peak node energy, which penalizes busy relays'],
            ['quality-of-service (QoS) throughput', 'largest rate under delay, reliability and energy rows'],
            ['multi-sink or mobile sink', 'several collection points, or a sink that moves between rounds'],
            ['stochastic routing', 'uncertain traffic, link quality or energy with known probabilities: optimize an expected value'],
            ['robust routing', 'uncertain data in a known range: protect against the worst case']], 30) +
        ann('Each one keeps the flow model of this chapter and adds rows, variables or a second objective.', 'margin-top:22px', True),
        'justify-content:flex-start'), 'Notes p. 109.', '109'))
    out.append(slide(S4, 'Summary', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' +
        card('Fairness', L('Balance energy or rate across nodes to prevent hotspots.', 32, False)) +
        card('Energy and delay', L('Short routes, with a penalty on busy relays.', 32, False), 'red') +
        card('QoS', L('Largest rate under delay, reliability and energy rows.', 32, False), 'gold') +
        card('Sinks and uncertainty', L('Several or moving sinks; stochastic or robust models for uncertain data.', 32, False)) + '</div>'),
        'Summary of Section 4.', '109', 'dark'))
    return out

def chapter_summary():
    return slide('Chapter summary', 'Chapter 6c in one slide', stage('<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px">' +
        card('Side constraints', L('Energy budgets and hop limits that couple many arcs break the network form; the model is a general LP.', 32, False)) +
        card('Energy model', M('E_i=\\textstyle\\sum e^{\\text{tx}}_{ij}f_{ij}+e^{\\text{rx}}\\sum f_{ki}', 36), 'red') +
        card('Linearizations', L('min-max: ' + m('E_i\\le E') + '. Lifetime: ' + m('f=Tg') + ' removes the product of ' + m('T') + ' and the flows.', 30, False), 'gold') +
        card('Objectives differ', L('Same network: least total and fewest hops do not fix the peak; min-max and lifetime do.', 32, False)) + '</div>'),
        'Summary of Chapter 6c.', '91–109', 'dark')
