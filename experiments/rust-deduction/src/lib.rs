use indexmap::{IndexMap, IndexSet};
use serde::{Deserialize, Serialize};

type NodeId = u16;
type Weights = IndexMap<NodeId, f64>;
type Edges = [Vec<NodeId>; 4];

const STARTING_NODES: [NodeId; 18] = [
    13, 26, 29, 34, 50, 53, 91, 94, 103, 112, 117, 132, 138, 141, 155, 174, 197, 198,
];
const REVEAL_TURNS: [usize; 5] = [3, 8, 13, 18, 24];
const DEFAULT_PRIOR: [f64; 3] = [0.25, 0.6, 1.0];
const UNREACHABLE: usize = usize::MAX;

#[derive(Deserialize)]
struct Node {
    id: NodeId,
    #[serde(default)]
    taxi: Vec<NodeId>,
    #[serde(default)]
    bus: Vec<NodeId>,
    #[serde(default)]
    underground: Vec<NodeId>,
    #[serde(default)]
    river: Vec<NodeId>,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Transport {
    Taxi,
    Bus,
    Underground,
    River,
}

#[derive(Deserialize)]
struct Move {
    #[serde(rename = "type")]
    transport: Transport,
    position: Option<NodeId>,
    secret: Option<bool>,
    double: Option<bool>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct History {
    moves: Vec<Move>,
    detectives_by_turn: Vec<Vec<NodeId>>,
    detective_starts: Vec<NodeId>,
    flee_prior: Option<Vec<f64>>,
}

#[derive(Serialize)]
#[serde(untagged)]
enum Outcome {
    State {
        possible: Vec<NodeId>,
        weights: Vec<(NodeId, f64)>,
    },
    Failure {
        error: String,
    },
}

/// The immutable board is shared by all calls, like Yard's TypeScript `GAME_GRAPH`.
pub struct Engine {
    edges: Vec<Option<Edges>>,
    node_count: usize,
}

impl Engine {
    pub fn from_json(graph: &str) -> serde_json::Result<Self> {
        let nodes: Vec<Node> = serde_json::from_str(graph)?;
        let mut edges = Vec::new();
        let mut node_count = 0;
        for node in nodes {
            let index = usize::from(node.id);
            let neighbors = [node.taxi, node.bus, node.underground, node.river];
            let last_neighbor = neighbors.iter().flatten().copied().max().unwrap_or(0);
            node_count = node_count.max(index.max(usize::from(last_neighbor)) + 1);
            if edges.len() <= index {
                edges.resize_with(index + 1, || None);
            }
            edges[index] = Some(neighbors);
        }
        Ok(Self { edges, node_count })
    }

    pub fn compute_json(&self, input: &str) -> serde_json::Result<String> {
        let history = serde_json::from_str(input)?;
        serde_json::to_string(&self.compute(&history))
    }

    fn compute(&self, history: &History) -> Outcome {
        let prior = history.flee_prior.as_deref().unwrap_or(&DEFAULT_PRIOR);
        // Preserve JS Set and Map insertion order, including in the error messages.
        let mut possible: IndexSet<_> = STARTING_NODES
            .into_iter()
            .filter(|node| !history.detective_starts.contains(node))
            .collect();
        let initial_weight = 1.0 / possible.len() as f64;
        let mut weights: Weights = possible
            .iter()
            .map(|&node| (node, initial_weight))
            .collect();
        let mut prune_against = None;

        for (turn, movement) in history.moves.iter().enumerate() {
            let detectives = prune_against.take().unwrap_or_else(|| {
                history
                    .detectives_by_turn
                    .get(turn)
                    .map_or(&[][..], Vec::as_slice)
            });
            if movement.double == Some(true) {
                prune_against = Some(detectives);
            }

            let threat = self.distance_to_nearest(detectives);
            let transports = movement.transports();
            possible = possible
                .iter()
                .flat_map(|&node| self.exits(node, transports))
                .collect();
            weights = self.expand_weights(&weights, transports, &threat, prior);
            if !detectives.is_empty() {
                possible.retain(|node| !detectives.contains(node));
                weights.retain(|node, _| !detectives.contains(node));
                normalize(&mut weights);
            }

            let round = turn + 1;
            if REVEAL_TURNS.contains(&round)
                && let Some(revealed) = movement.position
            {
                if !possible.contains(&revealed) {
                    let nodes = possible
                        .iter()
                        .map(NodeId::to_string)
                        .collect::<Vec<_>>()
                        .join(", ");
                    return Outcome::Failure {
                        error: format!(
                            "Deduction engine invariant violated: revealed node {revealed} not in possible set at turn {round}. Possible: [{nodes}]"
                        ),
                    };
                }
                possible.clear();
                possible.insert(revealed);
                weights.clear();
                weights.insert(revealed, 1.0);
            }
            if possible.is_empty() {
                return Outcome::Failure {
                    error: format!(
                        "Deduction engine invariant violated: empty possible set at turn {round}"
                    ),
                };
            }
        }

        Outcome::State {
            possible: possible.into_iter().collect(),
            weights: weights.into_iter().collect(),
        }
    }

    fn exits<'a>(
        &'a self,
        from: NodeId,
        transports: &'a [usize],
    ) -> impl Iterator<Item = NodeId> + 'a {
        let edges = self.edges.get(usize::from(from)).and_then(Option::as_ref);
        transports
            .iter()
            .flat_map(move |&transport| {
                edges
                    .into_iter()
                    .flat_map(move |edges| edges[transport].iter().copied())
            })
            .filter(move |&destination| destination != from)
    }

    fn distance_to_nearest(&self, detectives: &[NodeId]) -> Vec<usize> {
        let mut distances = vec![UNREACHABLE; self.node_count];
        let mut queue = Vec::new();
        for &source in detectives {
            if let Some(distance) = distances.get_mut(usize::from(source))
                && *distance != 0
            {
                *distance = 0;
                queue.push(source);
            }
        }

        let mut index = 0;
        while let Some(&node) = queue.get(index) {
            let next_distance = distances[usize::from(node)] + 1;
            for neighbor in self.exits(node, &[0, 1, 2, 3]) {
                let distance = &mut distances[usize::from(neighbor)];
                if *distance == UNREACHABLE {
                    *distance = next_distance;
                    queue.push(neighbor);
                }
            }
            index += 1;
        }
        distances
    }

    fn expand_weights(
        &self,
        weights: &Weights,
        transports: &[usize],
        threat: &[usize],
        prior: &[f64],
    ) -> Weights {
        let mut next = Weights::new();
        let factor = |node: NodeId| {
            if prior.is_empty() {
                return 1.0;
            }
            prior[threat[usize::from(node)].min(prior.len() - 1)]
        };
        for (&node, &weight) in weights {
            // An exit served by two transports counts twice when a secret ticket is used.
            let total: f64 = self.exits(node, transports).map(factor).sum();
            if total != 0.0 {
                for neighbor in self.exits(node, transports) {
                    *next.entry(neighbor).or_default() += (weight * factor(neighbor)) / total;
                }
            }
        }
        normalize(&mut next);
        next
    }
}

impl Move {
    fn transports(&self) -> &'static [usize] {
        if self.secret == Some(true) {
            return &[0, 1, 2, 3];
        }
        match self.transport {
            Transport::Taxi => &[0],
            Transport::Bus => &[1],
            Transport::Underground => &[2],
            Transport::River => &[3],
        }
    }
}

fn normalize(weights: &mut Weights) {
    let total: f64 = weights.values().sum();
    if total != 0.0 {
        for weight in weights.values_mut() {
            *weight /= total;
        }
    }
}

#[cfg(target_arch = "wasm32")]
mod wasm {
    use super::Engine;
    use wasm_bindgen::prelude::*;

    #[wasm_bindgen]
    pub struct DeductionEngine(Engine);

    #[wasm_bindgen]
    impl DeductionEngine {
        #[wasm_bindgen(constructor)]
        pub fn new(graph: &str) -> Result<DeductionEngine, JsError> {
            Engine::from_json(graph)
                .map(DeductionEngine)
                .map_err(JsError::from)
        }

        pub fn compute(&self, input: &str) -> Result<String, JsError> {
            self.0.compute_json(input).map_err(JsError::from)
        }
    }
}
