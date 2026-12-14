//! The Rust port of `apps/backend/src/app/helpers/heuristic-core.ts`.
//!
//! Return `Err` where the source throws: the caller gets an error there too. After changing a
//! signature, run `rust-anything refresh` to regenerate the bindings. `rust-anything diff` checks
//! behavior against what the source recorded.

#![forbid(unsafe_code)]

mod graph;

use crate::js;
use graph::{GRAPH, NODE_TABLE_SIZE};
use indexmap::IndexMap;
use serde_json::{Value, json};

const MALFORMED: &str = "TypeError: rankDetectiveMoves: malformed input";
const HOPS_UNREACHABLE: i64 = 999;
const MAX_SAFE_INTEGER: f64 = 9_007_199_254_740_991.0;
const TRANSPORTS: [Transport; 3] = [Transport::Taxi, Transport::Bus, Transport::Underground];

#[derive(Clone, Copy, PartialEq, Eq)]
enum Transport {
    Taxi,
    Bus,
    Underground,
}

impl Transport {
    fn name(self) -> &'static str {
        match self {
            Transport::Taxi => "taxi",
            Transport::Bus => "bus",
            Transport::Underground => "underground",
        }
    }
}

struct Player<'a> {
    role: &'a Value,
    position: i64,
    tickets: [i64; 3],
}

impl Player<'_> {
    fn tickets_for(&self, transport: Transport) -> i64 {
        self.tickets[transport as usize]
    }

    fn usable_after(&self, spent: Transport) -> Vec<Transport> {
        TRANSPORTS
            .into_iter()
            .filter(|&t| self.tickets_for(t) - i64::from(t == spent) > 0)
            .collect()
    }
}

struct Input<'a> {
    players: Vec<Player<'a>>,
    detective: Player<'a>,
    possible: Vec<i64>,
    weights: IndexMap<i64, f64>,
}

struct Candidate {
    key: String,
    transport: Transport,
    destination: i64,
    hops_to_top_suspect: i64,
    suspect_mass_within_1: f64,
    suspect_mass_within_2: f64,
    lands_on_suspect: bool,
    exits: i64,
    ticket_after: i64,
}

struct Visited([bool; NODE_TABLE_SIZE]);

impl Visited {
    fn new() -> Self {
        Visited([false; NODE_TABLE_SIZE])
    }

    /// Marks a node; true when it was not marked before. Every neighbour id is inside the
    /// table (the generator and a test check it), so only caller-supplied ids can miss.
    fn insert(&mut self, node: i64) -> bool {
        match slot(node).and_then(|i| self.0.get_mut(i)) {
            Some(seen) if !*seen => {
                *seen = true;
                true
            }
            _ => false,
        }
    }
}

fn slot(node: i64) -> Option<usize> {
    usize::try_from(node).ok().filter(|&i| i < NODE_TABLE_SIZE)
}

fn safe_integer(value: &Value) -> Option<i64> {
    let n = js::as_number(value)?;
    (n.is_finite() && n.fract() == 0.0 && n.abs() <= MAX_SAFE_INTEGER).then_some(n as i64)
}

fn is_js_string(value: &Value) -> bool {
    value.is_string() || (value.is_object() && js::string_units(value).is_some())
}

fn parse_player(value: &Value) -> Option<Player<'_>> {
    let object = value.as_object()?;
    let role = object.get("role").filter(|role| is_js_string(role))?;
    Some(Player {
        role,
        position: safe_integer(object.get("position")?)?,
        tickets: [
            safe_integer(object.get("taxiTickets")?)?,
            safe_integer(object.get("busTickets")?)?,
            safe_integer(object.get("undergroundTickets")?)?,
        ],
    })
}

fn parse_weight(value: &Value) -> Option<(i64, f64)> {
    match value.as_array()?.as_slice() {
        [node, weight] => Some((
            safe_integer(node)?,
            js::as_number(weight).filter(|w| w.is_finite())?,
        )),
        _ => None,
    }
}

fn parse_input(value: &Value) -> Option<Input<'_>> {
    let object = value.as_object()?;
    let players = object.get("players")?.as_array()?;
    let detective = object.get("detective")?;
    let possible = object.get("possible")?.as_array()?;
    let weights = object.get("weights")?.as_array()?;

    let mut ordered = IndexMap::with_capacity(weights.len());
    for pair in weights {
        let (node, weight) = parse_weight(pair)?;
        ordered.insert(node, weight);
    }

    Some(Input {
        players: players.iter().map(parse_player).collect::<Option<_>>()?,
        detective: parse_player(detective)?,
        possible: possible.iter().map(safe_integer).collect::<Option<_>>()?,
        weights: ordered,
    })
}

fn neighbors(node: i64, transport: Transport) -> &'static [u16] {
    slot(node).map_or(&[], |i| GRAPH[i][transport as usize])
}

fn neighbors_via(node: i64, types: &[Transport]) -> impl Iterator<Item = i64> + '_ {
    types
        .iter()
        .flat_map(move |&t| neighbors(node, t).iter().map(|&n| i64::from(n)))
}

fn degree(node: i64, types: &[Transport]) -> i64 {
    let mut seen = Visited::new();
    let mut count = 0;
    for n in neighbors_via(node, types) {
        if seen.insert(n) {
            count += 1;
        }
    }
    count
}

fn hop_distance(from: i64, to: i64, cap: i64, types: &[Transport]) -> i64 {
    if from == to {
        return 0;
    }
    let mut visited = Visited::new();
    visited.insert(from);
    let mut frontier = vec![from];
    for hops in 1..=cap {
        let mut next = Vec::new();
        for &current in &frontier {
            for n in neighbors_via(current, types) {
                if n == to {
                    return hops;
                }
                if visited.insert(n) {
                    next.push(n);
                }
            }
        }
        if next.is_empty() {
            break;
        }
        frontier = next;
    }
    HOPS_UNREACHABLE
}

fn weight_at(weights: &[f64; NODE_TABLE_SIZE], node: i64) -> f64 {
    slot(node).map_or(0.0, |i| weights[i])
}

/// Sums in BFS visiting order: float addition is not associative, so the order is part of
/// the result.
fn mass_within(
    origin: i64,
    radius: usize,
    weights: &[f64; NODE_TABLE_SIZE],
    types: &[Transport],
) -> f64 {
    let mut visited = Visited::new();
    visited.insert(origin);
    let mut frontier = vec![origin];
    let mut mass = weight_at(weights, origin);

    for _ in 0..radius {
        let mut next = Vec::new();
        for &current in &frontier {
            for n in neighbors_via(current, types) {
                if visited.insert(n) {
                    next.push(n);
                    mass += weight_at(weights, n);
                }
            }
        }
        if next.is_empty() {
            break;
        }
        frontier = next;
    }
    mass
}

fn other_detectives<'a, 'b>(input: &'b Input<'a>) -> impl Iterator<Item = &'b Player<'a>> {
    input
        .players
        .iter()
        .filter(|p| p.role.as_str() != Some("culprit") && p.role != input.detective.role)
}

fn build_candidates(input: &Input<'_>) -> Vec<Candidate> {
    let detective = &input.detective;
    let origin = detective.position;
    let occupied: Vec<i64> = other_detectives(input).map(|p| p.position).collect();

    // The first of the heaviest entries, as a stable descending sort would put it.
    let mut top_suspect: Option<(i64, f64)> = None;
    let mut dense = [0.0; NODE_TABLE_SIZE];
    for (&node, &weight) in &input.weights {
        if top_suspect.is_none_or(|(_, best)| weight > best) {
            top_suspect = Some((node, weight));
        }
        if let Some(i) = slot(node) {
            dense[i] = weight;
        }
    }

    let mut possible = Visited::new();
    for &node in &input.possible {
        possible.insert(node);
    }

    let mut best_transport_to: Vec<(i64, Transport, i64)> = Vec::new();
    for transport in TRANSPORTS {
        let available = detective.tickets_for(transport);
        if available <= 0 {
            continue;
        }
        for &destination in neighbors(origin, transport) {
            let destination = i64::from(destination);
            match best_transport_to
                .iter_mut()
                .find(|(d, _, _)| *d == destination)
            {
                Some(current) if available - 1 > current.2 => {
                    *current = (destination, transport, available - 1)
                }
                Some(_) => {}
                None => best_transport_to.push((destination, transport, available - 1)),
            }
        }
    }

    let mut candidates: Vec<Candidate> = Vec::new();
    for transport in TRANSPORTS {
        let available = detective.tickets_for(transport);
        if available <= 0 {
            continue;
        }
        let usable = detective.usable_after(transport);

        for &destination in neighbors(origin, transport) {
            let destination = i64::from(destination);
            if occupied.contains(&destination) {
                continue;
            }
            let chosen = best_transport_to.iter().find(|(d, _, _)| *d == destination);
            if chosen.is_none_or(|(_, best, _)| *best != transport) {
                continue;
            }
            if candidates.iter().any(|c| c.destination == destination) {
                continue;
            }

            candidates.push(Candidate {
                key: format!("{}_{destination}", transport.name()),
                transport,
                destination,
                hops_to_top_suspect: top_suspect.map_or(HOPS_UNREACHABLE, |(node, _)| {
                    hop_distance(destination, node, 12, &usable)
                }),
                suspect_mass_within_1: mass_within(destination, 1, &dense, &usable),
                suspect_mass_within_2: mass_within(destination, 2, &dense, &usable),
                lands_on_suspect: slot(destination).is_some_and(|i| possible.0[i]),
                exits: degree(destination, &usable),
                ticket_after: available - 1,
            });
        }
    }
    candidates
}

fn score(candidate: &Candidate, others: &[i64]) -> f64 {
    let spread = others.iter().fold(4, |worst, &other| {
        let d = hop_distance(candidate.destination, other, 4, &TRANSPORTS);
        worst.min(if d == HOPS_UNREACHABLE { 4 } else { d })
    });

    (if candidate.lands_on_suspect {
        1000.0
    } else {
        0.0
    }) + candidate.suspect_mass_within_1 * 500.0
        + candidate.suspect_mass_within_2 * 120.0
        - candidate.hops_to_top_suspect.min(12) as f64 * 25.0
        + candidate.exits as f64 * 2.0
        + spread as f64 * 4.0
}

/// Port of `rankDetectiveMoves` (`apps/backend/src/app/helpers/heuristic-core.ts:62`).
pub fn rank_detective_moves(arg0: Value) -> Result<Value, String> {
    let input = parse_input(&arg0).ok_or(MALFORMED)?;
    let candidates = build_candidates(&input);

    let others: Vec<i64> = other_detectives(&input).map(|p| p.position).collect();
    let mut ranked: Vec<(usize, f64)> = candidates
        .iter()
        .enumerate()
        .map(|(index, candidate)| (index, score(candidate, &others)))
        .collect();
    js::sort(&mut ranked, |a, b| b.1 - a.1);

    let role = input.detective.role;
    let listed: Vec<Value> = candidates
        .iter()
        .map(|c| {
            json!({
                "key": c.key,
                "move": {
                    "type": c.transport.name(),
                    "position": c.destination,
                    "secret": false,
                    "double": false,
                    "role": role,
                },
                "destinationName": format!("#{}", c.destination),
                "hopsToTopSuspect": c.hops_to_top_suspect,
                "suspectMassWithin1": js::number(c.suspect_mass_within_1),
                "suspectMassWithin2": js::number(c.suspect_mass_within_2),
                "landsOnSuspect": c.lands_on_suspect,
                "exits": c.exits,
                "ticketAfter": c.ticket_after,
            })
        })
        .collect();
    let order: Vec<&str> = ranked
        .iter()
        .filter_map(|&(index, _)| candidates.get(index).map(|c| c.key.as_str()))
        .collect();

    Ok(json!({ "candidates": listed, "ranked": order }))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn player(role: &str, position: i64, tickets: [i64; 3]) -> Value {
        json!({
            "role": role,
            "position": position,
            "taxiTickets": tickets[0],
            "busTickets": tickets[1],
            "undergroundTickets": tickets[2],
        })
    }

    #[test]
    fn graph_neighbours_stay_inside_the_table() {
        for row in &GRAPH {
            for list in row {
                assert!(list.iter().all(|&n| usize::from(n) < NODE_TABLE_SIZE));
            }
        }
    }

    #[test]
    fn malformed_input_is_a_type_error() {
        for input in [
            json!("x"),
            json!({}),
            json!({ "players": [], "possible": [], "weights": [] }),
        ] {
            assert_eq!(rank_detective_moves(input), Err(MALFORMED.to_string()));
        }
    }

    #[test]
    fn stranded_detective_has_no_candidates() {
        let detective = player("detective1", 1, [0, 0, 0]);
        let out = rank_detective_moves(json!({
            "players": [detective],
            "detective": detective,
            "possible": [],
            "weights": [],
        }));
        assert_eq!(out, Ok(json!({ "candidates": [], "ranked": [] })));
    }

    #[test]
    fn occupied_neighbours_are_skipped_and_suspect_is_ranked_first() {
        let detective = player("detective1", 1, [1, 0, 0]);
        let out = rank_detective_moves(json!({
            "players": [detective, player("detective2", 8, [1, 1, 1]), player("culprit", 9, [1, 1, 1])],
            "detective": detective,
            "possible": [9],
            "weights": [[9, 1.0]],
        }));
        let ranked = out.as_ref().ok().and_then(|v| v.get("ranked")).cloned();
        assert_eq!(ranked, Some(json!(["taxi_9"])));
    }
}
