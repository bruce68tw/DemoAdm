using Base.Models;
using Base.Services;
using BaseWeb.Controllers;
using BaseWeb.Services;
using Microsoft.AspNetCore.Mvc;

namespace DemoAdm.Controllers
{
    public class XpRoleController : BaseCrudCtrl
    {
        public async Task<ActionResult> Read()
        {
            return await new XgRoleRead().ReadA(this);
        }

        [HttpPost]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new XgRoleRead().GetPageA(Ctrl, dt));
        }

        public override XgRoleEdit EditSvc()
        {
            return new XgRoleEdit(Ctrl);
        }

        /*
        [HttpPost]
        public async Task<JsonResult> Create(string json)
        {
            return Json(await EditSvc().CreateA(_Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<JsonResult> Update(string key, string json)
        {
            return Json(await EditSvc().UpdateA(key, _Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<JsonResult> Delete(string key)
        {
            return Json(await EditSvc().DeleteA(key));
        }

        [HttpPost]
        public async Task<ContentResult> GetUpdJson(string key)
        {
            return JsonToCnt(await EditSvc().GetUpdJsonA(key));
        }

        [HttpPost]
        public async Task<ContentResult> GetViewJson(string key)
        {
            return JsonToCnt(await EditSvc().GetViewJsonA(key));
        }
        */

        //get user list for modal
        [HttpPost]
        public async Task<ContentResult> GetUsers(string deptId, string account)
        {
            await using var db = new Db();
            var rows = await db.GetRowsA(
                "select Id, Account, Name from XpUser where Account like @Account order by Account",
                ["Account", "%" + (account ?? "") + "%"]);
            return JsonsToCnt(rows);
        }

    }//class
}
