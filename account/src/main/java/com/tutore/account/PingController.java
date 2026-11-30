package com.tutore.account;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Internal route /accounts/ping, exposed by the gateway as /api/v1/accounts/ping. */
@RestController
@RequestMapping("/accounts")
public class PingController {

	@GetMapping("/ping")
	public String ping() {
		return "account is up";
	}

}
