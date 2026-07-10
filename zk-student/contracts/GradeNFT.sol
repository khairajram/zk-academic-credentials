// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./Verifier.sol";

contract GradeNFT is ERC721, Ownable {
    Verifier public verifier;
    uint256 public tokenCounter = 0;

    struct GradeInfo {
        string ipfsURI;
        uint256 merkleRoot;
    }

    mapping(uint256 => GradeInfo) public gradeInfo;

    constructor(address _verifier) ERC721("StudentGradeNFT", "SGN") {
        verifier = Verifier(_verifier);
    }

    function mintVerifiedNFT(
        address student,
        string memory ipfsURI,
        uint256[1] memory publicSignals, // e.g. [merkleRoot]
        Verifier.Proof memory proof
    ) public onlyOwner {
        // verify the ZK proof on-chain
        require(verifier.verifyProof(proof, publicSignals), "Invalid ZK proof");

        tokenCounter++;
        uint256 tokenId = tokenCounter;

        _safeMint(student, tokenId);

        gradeInfo[tokenId] = GradeInfo({
            ipfsURI: ipfsURI,
            merkleRoot: publicSignals[0]
        });
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {
        return gradeInfo[tokenId].ipfsURI;
    }
}
