// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArtChain {

    // Information om ett konstverk
    struct Artwork {
        uint256 id;
        address registrant;
        string title;
        string imageCID;
        bytes32 fileHash;
        uint256 timestamp;
    }

    // Lagrar konstverk med deras ID
    mapping(uint256 => Artwork) public artworks;

    // Räknar antalet registrerade konstverk
    uint256 public artworkCount;

    // Händelse när ett konstverk registreras
    event ArtworkRegistered(
        uint256 indexed id,
        address indexed registrant,
        string title
    );

    // Registrerar ett nytt konstverk
    function registerArtwork(
        string memory artworkTitle,
        string memory artworkCID,
        bytes32 artworkHash
    ) public {

        require(
            bytes(artworkTitle).length > 0,
            "Title cannot be empty"
        );

        require(
            bytes(artworkCID).length > 0,
            "CID cannot be empty"
        );

        artworkCount++;

        artworks[artworkCount] = Artwork({
            id: artworkCount,
            registrant: msg.sender,
            title: artworkTitle,
            imageCID: artworkCID,
            fileHash: artworkHash,
            timestamp: block.timestamp
        });

        emit ArtworkRegistered(
            artworkCount,
            msg.sender,
            artworkTitle
        );
    }

    // Hämtar ett konstverk via dess ID
    function getArtwork(uint256 artworkId)
        public
        view
        returns (Artwork memory)
    {
        require(
            artworkId > 0 && artworkId <= artworkCount,
            "Artwork does not exist"
        );

        return artworks[artworkId];
    }
}