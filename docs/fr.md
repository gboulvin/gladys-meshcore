# MeshCore

Réseau maillé LoRa MeshCore : nœuds, messages, batterie, qualité du signal

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **MeshCore** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Il vous faut une **radio compagnon** MeshCore avec le firmware WiFi, joignable sur votre réseau local. Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse de la radio** : son adresse IP ou son nom d'hôte ;
- **Port TCP** : 5000 par défaut ;
- **Intervalle de rafraîchissement** : fréquence de lecture de la batterie et des nœuds (60 s minimum).

Utilisez **Tester la connexion** pour vérifier le lien. Tout reste sur votre réseau local, rien ne passe par le cloud.

## Utilisation

Une fois connecté, un appareil **MeshCore** apparaît dans l'onglet Découverte. Il expose le niveau et la tension de la batterie, le nombre de nœuds connus, le rapport signal/bruit (SNR) du dernier message et son texte. Ajoutez-le à vos tableaux de bord et à vos scènes.

## Scènes et tableaux de bord

**Déclencheurs** : _Message reçu_ (filtre par radio ou expéditeur ; variables `sender`, `text`, `snr`), _Batterie de la radio faible_ (sous 20 %, variable `level`) et _Nouveau nœud découvert_ (variables `node`, `node_type`).

**Actions** : _Envoyer un message mesh_ (à un nœud par son nom ; sorties `sent`, `recipient`) et _Rafraîchir la radio_ (sorties `refreshed`, `nodes`).

**Widget** : _État MeshCore_ affiche la batterie, les nœuds connus, l'état du lien, le dernier message et un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-meshcore/issues).
