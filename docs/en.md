# MeshCore

MeshCore LoRa mesh network: nodes, messages, battery, signal quality

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **MeshCore** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

You need a MeshCore **companion radio** running the WiFi firmware, reachable on your local network. Open the **Configuration** tab and fill in:

- **Radio address**: its IP address or host name;
- **TCP port**: 5000 by default;
- **Refresh interval**: how often the battery and nodes are read (60 s minimum).

Use **Test the connection** to check the link. Everything stays on your local network, nothing goes through the cloud.

## Usage

Once connected, a **MeshCore** device appears in the Discovery tab. It exposes the battery level and voltage, the number of known nodes, the signal-to-noise ratio (SNR) of the last message and the text of that message. Add it to your dashboards and scenes.

## Scenes and dashboards

**Triggers**: _Message received_ (filter by radio or sender; variables `sender`, `text`, `snr`), _Radio battery low_ (below 20 %, variable `level`) and _New node discovered_ (variables `node`, `node_type`).

**Actions**: _Send a mesh message_ (to a node by name; outputs `sent`, `recipient`) and _Refresh the radio_ (outputs `refreshed`, `nodes`).

**Widget**: _MeshCore status_ shows the battery, the known nodes, the link state, the last message and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-meshcore/issues).
