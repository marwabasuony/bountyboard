// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BountyBoard {
    enum Status { Open, Submitted, Completed, Cancelled }
    struct Bounty {
        address poster;
        string title;
        string description;
        uint256 reward;
        address submitter;
        string submission;
        Status status;
        uint256 createdAt;
    }

    Bounty[] public bounties;
    mapping(address => uint256[]) private myBounties;

    function postBounty(string calldata title, string calldata description) external payable returns (uint256) {
        require(msg.value > 0, "Reward required");
        uint256 id = bounties.length;
        bounties.push(Bounty(msg.sender, title, description, msg.value, address(0), "", Status.Open, block.timestamp));
        myBounties[msg.sender].push(id);
        return id;
    }

    function submit(uint256 id, string calldata submission) external {
        Bounty storage b = bounties[id];
        require(b.status == Status.Open, "Not open");
        require(b.poster != msg.sender, "Can't submit own");
        b.submitter = msg.sender;
        b.submission = submission;
        b.status = Status.Submitted;
    }

    function approve(uint256 id) external {
        Bounty storage b = bounties[id];
        require(b.poster == msg.sender, "Not poster");
        require(b.status == Status.Submitted, "Not submitted");
        b.status = Status.Completed;
        payable(b.submitter).transfer(b.reward);
    }

    function cancel(uint256 id) external {
        Bounty storage b = bounties[id];
        require(b.poster == msg.sender, "Not poster");
        require(b.status == Status.Open, "Not open");
        b.status = Status.Cancelled;
        payable(msg.sender).transfer(b.reward);
    }

    function getBounty(uint256 id) external view returns (Bounty memory) { return bounties[id]; }
    function getMyBounties() external view returns (uint256[] memory) { return myBounties[msg.sender]; }

    function getRecent(uint256 count) external view returns (Bounty[] memory) {
        uint256 total = bounties.length;
        uint256 n = count > total ? total : count;
        Bounty[] memory result = new Bounty[](n);
        for (uint256 i = 0; i < n; i++) result[i] = bounties[total - 1 - i];
        return result;
    }

    function totalBounties() external view returns (uint256) { return bounties.length; }
}
